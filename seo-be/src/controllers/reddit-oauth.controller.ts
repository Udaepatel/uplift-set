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

const REDDIT_CLIENT_ID = process.env.REDDIT_CLIENT_ID;
const REDDIT_CLIENT_SECRET = process.env.REDDIT_CLIENT_SECRET;
const REDDIT_REDIRECT_URI = `${process.env.BACKEND_URL}/api/v1/auth/reddit/callback`;

const REDDIT_SCOPES = "submit,read,identity";

export async function authorizeReddit(req: Request, res: Response) {
  try {
    const clerkUserId = req.query.clerkUserId as string;

    if (!clerkUserId) {
      return sendError(res, "Missing clerkUserId parameter", 400);
    }

    if (!REDDIT_CLIENT_ID) {
      return sendError(res, "Reddit client ID not configured", 500);
    }

    const state = crypto.randomBytes(32).toString("hex");
    const authUrl = `https://www.reddit.com/api/v1/authorize?` +
      `client_id=${REDDIT_CLIENT_ID}&` +
      `response_type=code&` +
      `state=${state}&` +
      `redirect_uri=${encodeURIComponent(REDDIT_REDIRECT_URI)}&` +
      `duration=permanent&` +
      `scope=${encodeURIComponent(REDDIT_SCOPES)}`;

    res.cookie("reddit_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000,
      sameSite: "lax",
    });

    res.cookie("reddit_oauth_clerk_user_id", clerkUserId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000,
      sameSite: "lax",
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error("[Reddit OAuth] Authorization error:", error);
    return sendError(res, "Authorization failed", 500, error);
  }
}

export async function handleRedditCallback(req: Request, res: Response) {
  try {
    const { code, state, error } = req.query;
    const storedState = req.cookies?.reddit_oauth_state;
    const clerkUserId = req.cookies?.reddit_oauth_clerk_user_id;

    if (error) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/dashboard/publish-console?error=reddit_oauth_denied`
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

    if (!REDDIT_CLIENT_ID || !REDDIT_CLIENT_SECRET) {
      return sendError(res, "Reddit credentials not configured", 500);
    }

    const tokenResponse = await axios.post(
      "https://www.reddit.com/api/v1/access_token",
      new URLSearchParams({
        grant_type: "authorization_code",
        code: code as string,
        redirect_uri: REDDIT_REDIRECT_URI,
      }),
      {
        auth: {
          username: REDDIT_CLIENT_ID,
          password: REDDIT_CLIENT_SECRET,
        },
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": process.env.REDDIT_USER_AGENT || "SEO-Tool/1.0",
        },
      }
    );

    const { access_token, refresh_token, expires_in, token_type, scope } = tokenResponse.data;

    if (!access_token) {
      return sendError(res, "Failed to obtain access token", 500);
    }

    const userInfoResponse = await axios.get("https://oauth.reddit.com/api/v1/me", {
      headers: {
        Authorization: `${token_type} ${access_token}`,
        "User-Agent": process.env.REDDIT_USER_AGENT || "SEO-Tool/1.0",
      },
    });

    const redditUser = userInfoResponse.data;
    const userId = await getDatabaseUserId(clerkUserId);

    const expiresAt = expires_in
      ? new Date(Date.now() + expires_in * 1000)
      : null;

    const existingToken = await prisma.redditOAuthToken.findUnique({
      where: { userId },
    });

    const encryptedAccessToken = encrypt(access_token);
    const encryptedRefreshToken = refresh_token ? encrypt(refresh_token) : null;

    if (existingToken) {
      await prisma.redditOAuthToken.update({
        where: { id: existingToken.id },
        data: {
          accessToken: encryptedAccessToken,
          refreshToken: encryptedRefreshToken,
          tokenType: token_type || "bearer",
          tokenExpiresAt: expiresAt,
          scope: scope,
          redditUsername: redditUser.name,
          redditUserId: redditUser.id,
          isActive: true,
          lastUsedAt: new Date(),
        },
      });
    } else {
      await prisma.redditOAuthToken.create({
        data: {
          userId,
          accessToken: encryptedAccessToken,
          refreshToken: encryptedRefreshToken,
          tokenType: token_type || "bearer",
          tokenExpiresAt: expiresAt,
          scope: scope,
          redditUsername: redditUser.name,
          redditUserId: redditUser.id,
          isActive: true,
        },
      });
    }

    let integration = await prisma.publishingIntegration.findUnique({
      where: {
        userId_platform: {
          userId,
          platform: ConnectionPlatform.REDDIT,
        },
      },
    });

    if (!integration) {
      integration = await prisma.publishingIntegration.create({
        data: {
          userId,
          platform: ConnectionPlatform.REDDIT,
          redditOAuthTokenId: existingToken?.id || (await prisma.redditOAuthToken.findUnique({ where: { userId } }))?.id,
          isActive: true,
          autoPublish: false,
          publishAs: "PUBLISH",
        },
      });
    } else {
      integration = await prisma.publishingIntegration.update({
        where: { id: integration.id },
        data: {
          redditOAuthTokenId: existingToken?.id || (await prisma.redditOAuthToken.findUnique({ where: { userId } }))?.id,
          isActive: true,
          isVerified: true,
          lastSyncAt: new Date(),
        },
      });
    }

    res.clearCookie("reddit_oauth_state");
    res.clearCookie("reddit_oauth_clerk_user_id");

    res.redirect(
      `${process.env.FRONTEND_URL}/dashboard/publish-console?success=reddit_connected`
    );
  } catch (error: any) {
    console.error("[Reddit OAuth] Callback error:", error);
    res.redirect(
      `${process.env.FRONTEND_URL}/dashboard/publish-console?error=reddit_oauth_failed`
    );
  }
}

export async function disconnectReddit(req: Request, res: Response) {
  try {
    const clerkUserId = req.body.clerkUserId || req.query.clerkUserId;

    if (!clerkUserId) {
      return sendError(res, "Missing clerkUserId", 400);
    }

    const userId = await getDatabaseUserId(clerkUserId);

    const token = await prisma.redditOAuthToken.findUnique({
      where: { userId },
    });

    if (!token) {
      return sendError(res, "Reddit account not connected", 404);
    }

    await prisma.redditOAuthToken.update({
      where: { id: token.id },
      data: { isActive: false },
    });

    await prisma.publishingIntegration.updateMany({
      where: {
        userId,
        platform: ConnectionPlatform.REDDIT,
      },
      data: {
        isActive: false,
      },
    });

    return sendSuccess(res, { message: "Reddit account disconnected" });
  } catch (error: any) {
    console.error("[Reddit OAuth] Disconnect error:", error);
    return sendError(res, "Failed to disconnect Reddit account", 500, error);
  }
}

export async function getRedditStatus(req: Request, res: Response) {
  try {
    const clerkUserId = req.query.clerkUserId as string;

    if (!clerkUserId) {
      return sendError(res, "Missing clerkUserId", 400);
    }

    const userId = await getDatabaseUserId(clerkUserId);

    const token = await prisma.redditOAuthToken.findUnique({
      where: { userId },
      select: {
        id: true,
        redditUsername: true,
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
          platform: ConnectionPlatform.REDDIT,
        },
      },
    });

    return sendSuccess(res, {
      connected: token.isActive,
      username: token.redditUsername,
      connectedAt: token.connectedAt,
      lastUsedAt: token.lastUsedAt,
      integrationId: integration?.id,
      isActive: integration?.isActive,
    });
  } catch (error: any) {
    console.error("[Reddit OAuth] Status error:", error);
    return sendError(res, "Failed to get Reddit status", 500, error);
  }
}

