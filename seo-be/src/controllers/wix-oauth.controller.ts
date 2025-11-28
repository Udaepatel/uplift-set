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
 * GET /api/v1/auth/wix/authorize
 * Initiate Wix OAuth flow
 */
export async function authorizeWix(req: Request, res: Response) {
  try {
    const { site_id, redirect_uri } = req.query;

    if (!site_id) {
      return sendError(res, "Missing site_id parameter", 400);
    }

    const appId = process.env.WIX_APP_ID;
    if (!appId) {
      return sendError(res, "Wix app ID not configured", 500);
    }

    const scopes = process.env.WIX_SCOPES || "blog.manage";
    const redirectUri = redirect_uri || `${process.env.BACKEND_URL}/api/v1/auth/wix/callback`;

    // Generate state for CSRF protection
    const state = crypto.randomBytes(32).toString("hex");

    // Build Wix OAuth URL
    const authUrl = `https://www.wix.com/oauth/authorize?` +
      `appId=${appId}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent(scopes)}&` +
      `redirect_uri=${encodeURIComponent(redirectUri as string)}&` +
      `state=${state}`;

    console.log(`[Wix OAuth] Redirecting to: ${authUrl}`);

    // Store state in cookie for verification
    res.cookie("wix_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000, // 10 minutes
      sameSite: "lax",
    });

    // Store site_id in cookie for retrieval in callback
    res.cookie("wix_oauth_site_id", site_id as string, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000,
      sameSite: "lax",
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error("[Wix OAuth] Authorization error:", error);
    return sendError(res, "Authorization failed", 500, error);
  }
}

/**
 * GET /api/v1/auth/wix/callback
 * Handle Wix OAuth callback
 */
export async function handleWixCallback(req: Request, res: Response) {
  try {
    const { code, state } = req.query;
    const storedState = req.cookies?.wix_oauth_state;
    const storedSiteId = req.cookies?.wix_oauth_site_id;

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

    const appId = process.env.WIX_APP_ID;
    const appSecret = process.env.WIX_APP_SECRET;

    if (!appId || !appSecret) {
      return sendError(res, "Wix credentials not configured", 500);
    }

    // Exchange code for access token
    const tokenUrl = "https://www.wixapis.com/oauth/access";
    
    const tokenResponse = await axios.post(
      tokenUrl,
      {
        grant_type: "authorization_code",
        client_id: appId,
        client_secret: appSecret,
        code: code,
        redirect_uri: `${process.env.BACKEND_URL}/api/v1/auth/wix/callback`,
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
        `https://www.wixapis.com/sites/v2/site/${storedSiteId}`,
        {
          headers: {
            Authorization: `Bearer ${access_token}`,
            "wix-site-id": storedSiteId as string,
          },
        }
      );
      siteInfo = siteResponse.data?.site || {};
    } catch (error) {
      console.warn("[Wix OAuth] Could not fetch site info:", error);
    }

    // Get user ID from query (passed from frontend)
    const userId = req.query.userId as string;
    if (!userId) {
      // Redirect to frontend to get user ID
      const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
      return res.redirect(
        `${frontendUrl}/auth/wix?code=${code}&state=${state}&site_id=${storedSiteId}`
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
    const oauthToken = await prisma.wixOAuthToken.upsert({
      where: {
        userId_wixSiteId: {
          userId: databaseUserId,
          wixSiteId: storedSiteId as string,
        },
      },
      update: {
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt: expiresAt,
        isActive: true,
        lastUsedAt: new Date(),
        siteName: siteInfo.displayName || siteInfo.name,
        siteUrl: siteInfo.url,
      },
      create: {
        userId: databaseUserId,
        wixSiteId: storedSiteId as string,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt: expiresAt,
        isActive: true,
        connectedAt: new Date(),
        siteName: siteInfo.displayName || siteInfo.name,
        siteUrl: siteInfo.url,
      },
    });

    // Update or create PublishingIntegration with OAuth connection
    await prisma.publishingIntegration.upsert({
      where: {
        userId_platform: {
          userId: databaseUserId,
          platform: ConnectionPlatform.WIX,
        },
      },
      update: {
        wixConnectionMethod: "OAUTH",
        wixOAuthTokenId: oauthToken.id,
        wixSiteId: storedSiteId as string,
        isActive: true,
        isVerified: true,
        autoPublish: false,
        publishAs: "PUBLISH",
      },
      create: {
        userId: databaseUserId,
        platform: ConnectionPlatform.WIX,
        wixConnectionMethod: "OAUTH",
        wixOAuthTokenId: oauthToken.id,
        wixSiteId: storedSiteId as string,
        isActive: true,
        isVerified: true,
        autoPublish: false,
        publishAs: "PUBLISH",
      },
    });

    // Clear state cookies
    res.clearCookie("wix_oauth_state");
    res.clearCookie("wix_oauth_site_id");

    // Redirect to frontend success page
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(`${frontendUrl}/dashboard/publish-console?wix_connected=true&tab=wix`);
  } catch (error: any) {
    console.error("[Wix OAuth] Callback error:", error);
    return sendError(res, "Callback processing failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/wix/refresh
 * Refresh Wix access token
 */
export async function refreshWixToken(req: Request, res: Response) {
  try {
    const { refresh_token, site_id } = req.body;

    if (!refresh_token || !site_id) {
      return sendError(res, "Missing refresh_token or site_id", 400);
    }

    const appId = process.env.WIX_APP_ID;
    const appSecret = process.env.WIX_APP_SECRET;

    if (!appId || !appSecret) {
      return sendError(res, "Wix credentials not configured", 500);
    }

    // Exchange refresh token for new access token
    const tokenUrl = "https://www.wixapis.com/oauth/access";

    const tokenResponse = await axios.post(
      tokenUrl,
      {
        grant_type: "refresh_token",
        client_id: appId,
        client_secret: appSecret,
        refresh_token: refresh_token,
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
    const tokens = await prisma.wixOAuthToken.findMany({
      where: { wixSiteId: site_id as string, isActive: true },
    });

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

    await prisma.wixOAuthToken.update({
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
    console.error("[Wix OAuth] Refresh error:", error);
    return sendError(res, "Token refresh failed", 500, error);
  }
}

