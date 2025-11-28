import type { Request, Response } from "express";
import { ConnectionPlatform } from "@prisma/client";
import axios from "axios";
import crypto from "crypto";
import { prisma } from "../config/db.config";
import { encrypt, decrypt } from "../utils/encryption";
import { getDatabaseUserId } from "../utils/user.utils";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";

/**
 * GET /api/v1/auth/webflow/authorize
 * Initiate Webflow OAuth flow
 */
export async function authorizeWebflow(req: Request, res: Response) {
  try {
    const { site_id, redirect_uri } = req.query;

    if (!site_id) {
      return sendError(res, "Missing site_id parameter", 400);
    }

    const clientId = process.env.WEBFLOW_CLIENT_ID;
    if (!clientId) {
      return sendError(res, "Webflow client ID not configured", 500);
    }

    const scopes = process.env.WEBFLOW_SCOPES || "sites:read sites:write collections:read collections:write";
    const redirectUri = redirect_uri || `${process.env.BACKEND_URL}/api/v1/auth/webflow/callback`;

    // Generate state for CSRF protection
    const state = crypto.randomBytes(32).toString("hex");

    // Build Webflow OAuth URL
    const authUrl = `https://webflow.com/oauth/authorize?` +
      `client_id=${clientId}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent(scopes)}&` +
      `redirect_uri=${encodeURIComponent(redirectUri as string)}&` +
      `state=${state}`;

    console.log(`[Webflow OAuth] Redirecting to: ${authUrl}`);

    // Store state in cookie for verification
    res.cookie("webflow_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000, // 10 minutes
      sameSite: "lax",
    });

    // Store site_id in cookie for retrieval in callback
    res.cookie("webflow_oauth_site_id", site_id as string, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000,
      sameSite: "lax",
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error("[Webflow OAuth] Authorization error:", error);
    return sendError(res, "Authorization failed", 500, error);
  }
}

/**
 * GET /api/v1/auth/webflow/callback
 * Handle Webflow OAuth callback
 */
export async function handleWebflowCallback(req: Request, res: Response) {
  try {
    const { code, state } = req.query;
    const storedState = req.cookies?.webflow_oauth_state;
    const storedSiteId = req.cookies?.webflow_oauth_site_id;

    if (!code || !state) {
      return sendError(res, "Missing required OAuth parameters", 400);
    }

    // Verify state (CSRF protection)
    if (state !== storedState) {
      return sendError(res, "Invalid state parameter", 400);
    }

    if (!storedSiteId) {
      return sendError(res, "Site ID not found in session", 400);
    }

    const clientId = process.env.WEBFLOW_CLIENT_ID;
    const clientSecret = process.env.WEBFLOW_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return sendError(res, "Webflow credentials not configured", 500);
    }

    // Exchange code for access token
    const tokenUrl = "https://api.webflow.com/v1/oauth/access_token";
    
    const tokenResponse = await axios.post(
      tokenUrl,
      {
        client_id: clientId,
        client_secret: clientSecret,
        code: code,
        grant_type: "authorization_code",
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;

    if (!access_token) {
      return sendError(res, "Failed to obtain access token", 500);
    }

    // Get site information
    let siteInfo: any = {};
    try {
      const siteResponse = await axios.get(
        `https://api.webflow.com/v2/sites/${storedSiteId}`,
        {
          headers: {
            Authorization: `Bearer ${access_token}`,
          },
        }
      );
      siteInfo = siteResponse.data || {};
    } catch (error) {
      console.warn("[Webflow OAuth] Could not fetch site info:", error);
    }

    // Get user ID from query (passed from frontend)
    const userId = req.query.userId as string;
    if (!userId) {
      // Redirect to frontend to get user ID
      const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
      return res.redirect(
        `${frontendUrl}/auth/webflow?code=${code}&state=${state}&site_id=${storedSiteId}`
      );
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Encrypt and store tokens
    const encryptedAccessToken = encrypt(access_token);
    const encryptedRefreshToken = refresh_token ? encrypt(refresh_token) : null;
    const expiresAt = expires_in
      ? new Date(Date.now() + expires_in * 1000)
      : null;

    // Upsert OAuth token
    const oauthToken = await prisma.webflowOAuthToken.upsert({
      where: {
        userId_siteId: {
          userId: databaseUserId,
          siteId: storedSiteId as string,
        },
      },
      update: {
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt: expiresAt,
        isActive: true,
        lastUsedAt: new Date(),
        siteName: siteInfo.name,
        siteUrl: siteInfo.preferredDomain || siteInfo.shortName,
      },
      create: {
        userId: databaseUserId,
        siteId: storedSiteId as string,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt: expiresAt,
        isActive: true,
        connectedAt: new Date(),
        siteName: siteInfo.name,
        siteUrl: siteInfo.preferredDomain || siteInfo.shortName,
      },
    });

    // Update or create PublishingIntegration with OAuth connection
    await prisma.publishingIntegration.upsert({
      where: {
        userId_platform: {
          userId: databaseUserId,
          platform: ConnectionPlatform.WEBFLOW,
        },
      },
      update: {
        webflowConnectionMethod: "OAUTH",
        webflowOAuthTokenId: oauthToken.id,
        webflowSiteId: storedSiteId as string,
        isActive: true,
        isVerified: true,
      },
      create: {
        userId: databaseUserId,
        platform: ConnectionPlatform.WEBFLOW,
        webflowConnectionMethod: "OAUTH",
        webflowOAuthTokenId: oauthToken.id,
        webflowSiteId: storedSiteId as string,
        isActive: true,
        isVerified: true,
      },
    });

    // Clear state cookies
    res.clearCookie("webflow_oauth_state");
    res.clearCookie("webflow_oauth_site_id");

    // Redirect to frontend success page
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(`${frontendUrl}/dashboard/publish-console?webflow_connected=true&tab=webflow`);
  } catch (error: any) {
    console.error("[Webflow OAuth] Callback error:", error);
    return sendError(res, "Callback processing failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/webflow/refresh
 * Refresh Webflow access token
 */
export async function refreshWebflowToken(req: Request, res: Response) {
  try {
    const { refresh_token, site_id } = req.body;

    if (!refresh_token || !site_id) {
      return sendError(res, "Missing refresh_token or site_id", 400);
    }

    const clientId = process.env.WEBFLOW_CLIENT_ID;
    const clientSecret = process.env.WEBFLOW_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return sendError(res, "Webflow credentials not configured", 500);
    }

    // Exchange refresh token for new access token
    const tokenUrl = "https://api.webflow.com/v1/oauth/access_token";

    const tokenResponse = await axios.post(
      tokenUrl,
      {
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refresh_token,
        grant_type: "refresh_token",
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const { access_token, refresh_token: new_refresh_token, expires_in } = tokenResponse.data;

    if (!access_token) {
      return sendError(res, "Failed to refresh access token", 500);
    }

    // Find token in database
    const tokens = await prisma.webflowOAuthToken.findMany({
      where: { siteId: site_id as string, isActive: true },
    });

    const { decrypt } = await import("../utils/encryption");
    
    let tokenRecord = null;
    for (const token of tokens) {
      try {
        if (token.refreshToken && decrypt(token.refreshToken) === refresh_token) {
          tokenRecord = token;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!tokenRecord) {
      return sendError(res, "Token not found", 404);
    }

    // Update token
    const encryptedAccessToken = encrypt(access_token);
    const encryptedRefreshToken = new_refresh_token ? encrypt(new_refresh_token) : tokenRecord.refreshToken;
    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : null;

    await prisma.webflowOAuthToken.update({
      where: { id: tokenRecord.id },
      data: {
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt: expiresAt,
        lastUsedAt: new Date(),
      },
    });

    return sendSuccess(res, {
      access_token: access_token,
      refresh_token: new_refresh_token || refresh_token,
      expires_in: expires_in,
    });
  } catch (error: any) {
    console.error("[Webflow OAuth] Refresh error:", error);
    return sendError(res, "Token refresh failed", 500, error);
  }
}

