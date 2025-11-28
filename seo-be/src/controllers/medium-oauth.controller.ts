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

const MEDIUM_CLIENT_ID = process.env.MEDIUM_CLIENT_ID;
const MEDIUM_CLIENT_SECRET = process.env.MEDIUM_CLIENT_SECRET;
const MEDIUM_REDIRECT_URI = `${process.env.BACKEND_URL}/api/v1/auth/medium/callback`;

const MEDIUM_SCOPES = "basicProfile,publishPost";

export async function authorizeMedium(req: Request, res: Response) {
  try {
    const clerkUserId = req.query.clerkUserId as string;

    if (!clerkUserId) {
      return sendError(res, "Missing clerkUserId parameter", 400);
    }

    if (!MEDIUM_CLIENT_ID) {
      return sendError(res, "Medium client ID not configured", 500);
    }

    const state = crypto.randomBytes(32).toString("hex");
    const authUrl = `https://medium.com/m/oauth/authorize?` +
      `client_id=${MEDIUM_CLIENT_ID}&` +
      `scope=${encodeURIComponent(MEDIUM_SCOPES)}&` +
      `state=${state}&` +
      `response_type=code&` +
      `redirect_uri=${encodeURIComponent(MEDIUM_REDIRECT_URI)}`;

    res.cookie("medium_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000,
      sameSite: "lax",
    });

    res.cookie("medium_oauth_clerk_user_id", clerkUserId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000,
      sameSite: "lax",
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error("[Medium OAuth] Authorization error:", error);
    return sendError(res, "Authorization failed", 500, error);
  }
}

export async function handleMediumCallback(req: Request, res: Response) {
  try {
    const { code, state, error } = req.query;
    const storedState = req.cookies?.medium_oauth_state;
    const clerkUserId = req.cookies?.medium_oauth_clerk_user_id;

    if (error) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/dashboard/publish-console?error=medium_oauth_denied`
      );
    }

    if (!code || !state) {
      return sendError(res, "Missing required OAuth parameters", 400);
    }

    if (state !== storedState) {
      return sendError(res, "Invalid state parameter", 400);
    }

    if (!clerkUserId) {
      return sendError(res, "User ID not found in session", 400);
    }

    if (!MEDIUM_CLIENT_ID || !MEDIUM_CLIENT_SECRET) {
      return sendError(res, "Medium credentials not configured", 500);
    }

    const tokenResponse = await axios.post(
      "https://api.medium.com/v1/tokens",
      {
        code: code as string,
        client_id: MEDIUM_CLIENT_ID,
        client_secret: MEDIUM_CLIENT_SECRET,
        grant_type: "authorization_code",
        redirect_uri: MEDIUM_REDIRECT_URI,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }
    );

    const { access_token, refresh_token, expires_at, token_type } = tokenResponse.data;

    if (!access_token) {
      return sendError(res, "Failed to obtain access token", 500);
    }

    const userInfoResponse = await axios.get("https://api.medium.com/v1/me", {
      headers: {
        Authorization: `Bearer ${access_token}`,
        Accept: "application/json",
      },
    });

    const mediumUser = userInfoResponse.data.data;
    const userId = await getDatabaseUserId(clerkUserId);

    const expiresAt = expires_at ? new Date(expires_at * 1000) : null;

    const existingToken = await prisma.mediumOAuthToken.findUnique({
      where: { userId },
    });

    const encryptedAccessToken = encrypt(access_token);
    const encryptedRefreshToken = refresh_token ? encrypt(refresh_token) : null;

    if (existingToken) {
      await prisma.mediumOAuthToken.update({
        where: { id: existingToken.id },
        data: {
          accessToken: encryptedAccessToken,
          refreshToken: encryptedRefreshToken,
          tokenType: token_type || "bearer",
          tokenExpiresAt: expiresAt,
          mediumUserId: mediumUser.id,
          mediumUsername: mediumUser.username,
          isActive: true,
          lastUsedAt: new Date(),
        },
      });
    } else {
      await prisma.mediumOAuthToken.create({
        data: {
          userId,
          accessToken: encryptedAccessToken,
          refreshToken: encryptedRefreshToken,
          tokenType: token_type || "bearer",
          tokenExpiresAt: expiresAt,
          mediumUserId: mediumUser.id,
          mediumUsername: mediumUser.username,
          isActive: true,
        },
      });
    }

    let integration = await prisma.publishingIntegration.findUnique({
      where: {
        userId_platform: {
          userId,
          platform: ConnectionPlatform.MEDIUM,
        },
      },
    });

    if (!integration) {
      integration = await prisma.publishingIntegration.create({
        data: {
          userId,
          platform: ConnectionPlatform.MEDIUM,
          mediumOAuthTokenId: existingToken?.id || (await prisma.mediumOAuthToken.findUnique({ where: { userId } }))?.id,
          isActive: true,
          autoPublish: false,
          publishAs: "PUBLISH",
        },
      });
    } else {
      integration = await prisma.publishingIntegration.update({
        where: { id: integration.id },
        data: {
          mediumOAuthTokenId: existingToken?.id || (await prisma.mediumOAuthToken.findUnique({ where: { userId } }))?.id,
          isActive: true,
          isVerified: true,
          lastSyncAt: new Date(),
        },
      });
    }

    res.clearCookie("medium_oauth_state");
    res.clearCookie("medium_oauth_clerk_user_id");

    res.redirect(
      `${process.env.FRONTEND_URL}/dashboard/publish-console?success=medium_connected`
    );
  } catch (error: any) {
    console.error("[Medium OAuth] Callback error:", error);
    res.redirect(
      `${process.env.FRONTEND_URL}/dashboard/publish-console?error=medium_oauth_failed`
    );
  }
}

export async function disconnectMedium(req: Request, res: Response) {
  try {
    const clerkUserId = req.body.clerkUserId || req.query.clerkUserId;

    if (!clerkUserId) {
      return sendError(res, "Missing clerkUserId", 400);
    }

    const userId = await getDatabaseUserId(clerkUserId);

    const token = await prisma.mediumOAuthToken.findUnique({
      where: { userId },
    });

    if (!token) {
      return sendError(res, "Medium account not connected", 404);
    }

    await prisma.mediumOAuthToken.update({
      where: { id: token.id },
      data: { isActive: false },
    });

    await prisma.publishingIntegration.updateMany({
      where: {
        userId,
        platform: ConnectionPlatform.MEDIUM,
      },
      data: {
        isActive: false,
      },
    });

    return sendSuccess(res, { message: "Medium account disconnected" });
  } catch (error: any) {
    console.error("[Medium OAuth] Disconnect error:", error);
    return sendError(res, "Failed to disconnect Medium account", 500, error);
  }
}

export async function getMediumStatus(req: Request, res: Response) {
  try {
    const clerkUserId = req.query.clerkUserId as string;

    if (!clerkUserId) {
      return sendError(res, "Missing clerkUserId", 400);
    }

    const userId = await getDatabaseUserId(clerkUserId);

    const token = await prisma.mediumOAuthToken.findUnique({
      where: { userId },
      select: {
        id: true,
        mediumUsername: true,
        isActive: true,
        connectedAt: true,
        lastUsedAt: true,
      },
    });

    if (!token) {
      return sendSuccess(res, { connected: false });
    }

    const integration = await prisma.publishingIntegration.findUnique({
      where: {
        userId_platform: {
          userId,
          platform: ConnectionPlatform.MEDIUM,
        },
      },
    });

    return sendSuccess(res, {
      connected: token.isActive,
      username: token.mediumUsername,
      connectedAt: token.connectedAt,
      lastUsedAt: token.lastUsedAt,
      integrationId: integration?.id,
      isActive: integration?.isActive,
    });
  } catch (error: any) {
    console.error("[Medium OAuth] Status error:", error);
    return sendError(res, "Failed to get Medium status", 500, error);
  }
}

