import type { Request, Response } from "express";
import { ConnectionPlatform } from "@prisma/client";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { encrypt } from "../utils/encryption";
import { getDatabaseUserId } from "../utils/user.utils";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import crypto from "crypto";

/**
 * Helper: Generate secure access token
 */
function generateAccessToken(userId: string): string {
  const randomBytes = crypto.randomBytes(32).toString("hex");
  const timestamp = Date.now().toString();
  return `wp_token_${userId}_${timestamp}_${randomBytes}`;
}

/**
 * Helper: Generate secure refresh token
 */
function generateRefreshToken(userId: string): string {
  const randomBytes = crypto.randomBytes(32).toString("hex");
  const timestamp = Date.now().toString();
  return `wp_refresh_${userId}_${timestamp}_${randomBytes}`;
}

/**
 * Helper: Extract WordPress site URL from redirect URI
 */
function extractWordPressUrl(redirectUri: string): string {
  try {
    const url = new URL(redirectUri);
    return `${url.protocol}//${url.host}`;
  } catch {
    // If URL parsing fails, try to extract domain manually
    const match = redirectUri.match(/https?:\/\/([^\/]+)/);
    if (match) {
      return `${redirectUri.startsWith("https") ? "https" : "http"}://${match[1]}`;
    }
    return redirectUri;
  }
}

/**
 * GET /api/v1/auth/wordpress/authorize
 * Initiate OAuth flow - redirects to frontend for Clerk login
 */
export async function authorizeWordPress(req: Request, res: Response) {
  try {
    const { redirect_uri, state } = req.query;

    if (!redirect_uri || !state) {
      return sendError(res, "Missing redirect_uri or state parameter", 400);
    }

    // Store state in session/redis for verification (for now, we'll pass it through)
    // In production, you might want to use Redis or session storage
    
    // Redirect to frontend auth page (which uses Clerk)
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const authUrl = `${frontendUrl}/auth/wordpress?` +
      `redirect_uri=${encodeURIComponent(redirect_uri as string)}&` +
      `state=${encodeURIComponent(state as string)}`;

    console.log(`[WordPress OAuth] Redirecting to: ${authUrl}`);
    
    res.redirect(authUrl);
  } catch (error) {
    console.error("[WordPress OAuth] Authorization error:", error);
    return sendError(res, "Authorization failed", 500, error);
  }
}

/**
 * GET /api/v1/auth/wordpress/callback
 * Handle OAuth callback from frontend after Clerk login
 */
export async function handleWordPressCallback(req: Request, res: Response) {
  try {
    const { code, state, redirect_uri, userId } = req.query;

    if (!code || !state || !userId) {
      return sendError(res, "Missing required parameters (code, state, or userId)", 400);
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId as string);
    
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Generate access and refresh tokens
    const accessToken = generateAccessToken(databaseUserId);
    const refreshToken = generateRefreshToken(databaseUserId);
    const expiresIn = 3600; // 1 hour

    // Extract WordPress site URL from redirect URI
    const wordpressSiteUrl = extractWordPressUrl(redirect_uri as string);

    console.log(`[WordPress OAuth] Creating token for user ${databaseUserId}, site ${wordpressSiteUrl}`);

    // Store token in database
    const oauthToken = await prisma.wordPressOAuthToken.upsert({
      where: {
        userId_wordpressSiteUrl: {
          userId: databaseUserId,
          wordpressSiteUrl: wordpressSiteUrl,
        },
      },
      update: {
        accessToken: encrypt(accessToken),
        refreshToken: encrypt(refreshToken),
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
        isActive: true,
        lastUsedAt: new Date(),
      },
      create: {
        userId: databaseUserId,
        wordpressSiteUrl: wordpressSiteUrl,
        accessToken: encrypt(accessToken),
        refreshToken: encrypt(refreshToken),
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
        isActive: true,
        connectedAt: new Date(),
      },
    });

    // Update or create PublishingIntegration with plugin connection
    await prisma.publishingIntegration.upsert({
      where: {
        userId_platform: {
          userId: databaseUserId,
          platform: ConnectionPlatform.WORDPRESS,
        },
      },
      update: {
        wordpressConnectionMethod: "PLUGIN",
        wordpressOAuthTokenId: oauthToken.id,
        wordpressUrl: wordpressSiteUrl,
        isActive: true,
        isVerified: true,
        // Preserve autoPublish if it exists, otherwise default to false
        autoPublish: undefined, // Don't overwrite existing value
      },
      create: {
        userId: databaseUserId,
        platform: ConnectionPlatform.WORDPRESS,
        wordpressConnectionMethod: "PLUGIN",
        wordpressOAuthTokenId: oauthToken.id,
        wordpressUrl: wordpressSiteUrl,
        isActive: true,
        isVerified: true,
        autoPublish: false, // Default to false for new integrations
        publishAs: "PUBLISH", // Default publish mode
      },
    });

    // Redirect back to WordPress with tokens
    const callbackUrl = `${redirect_uri}&` +
      `access_token=${accessToken}&` +
      `refresh_token=${refreshToken}&` +
      `expires_in=${expiresIn}&` +
      `user_id=${databaseUserId}`;

    console.log(`[WordPress OAuth] ✅ Token created, redirecting to WordPress`);
    
    res.redirect(callbackUrl);
  } catch (error) {
    console.error("[WordPress OAuth] Callback error:", error);
    return sendError(res, "Callback processing failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/wordpress/token
 * Exchange authorization code for tokens (for standard OAuth flow)
 */
export async function exchangeToken(req: Request, res: Response) {
  try {
    const { code, redirect_uri } = req.body;

    if (!code || !redirect_uri) {
      return sendError(res, "Missing code or redirect_uri", 400);
    }

    // In a full OAuth implementation, you would:
    // 1. Verify the authorization code
    // 2. Exchange it for tokens
    // For now, we're using the callback flow directly
    
    return sendError(res, "Token exchange not implemented. Use callback flow instead.", 501);
  } catch (error) {
    console.error("[WordPress OAuth] Token exchange error:", error);
    return sendError(res, "Token exchange failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/wordpress/refresh
 * Refresh access token using refresh token
 */
export async function refreshToken(req: Request, res: Response) {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return sendError(res, "Missing refresh_token", 400);
    }

    // Find token in database
    const tokens = await prisma.wordPressOAuthToken.findMany({
      where: { isActive: true },
    });

    // Find matching refresh token
    let tokenRecord = null;
    const { decrypt } = await import("../utils/encryption");
    
    for (const token of tokens) {
      try {
        if (token.refreshToken && decrypt(token.refreshToken) === refresh_token) {
          tokenRecord = token;
          break;
        }
      } catch (e) {
        // Skip invalid tokens
        continue;
      }
    }

    if (!tokenRecord) {
      return sendError(res, "Invalid refresh token", 401);
    }

    // Generate new access token
    const newAccessToken = generateAccessToken(tokenRecord.userId);
    const expiresIn = 3600; // 1 hour

    // Update token
    await prisma.wordPressOAuthToken.update({
      where: { id: tokenRecord.id },
      data: {
        accessToken: encrypt(newAccessToken),
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
        lastUsedAt: new Date(),
      },
    });

    console.log(`[WordPress OAuth] ✅ Token refreshed for user ${tokenRecord.userId}`);

    return sendSuccess(res, {
      access_token: newAccessToken,
      expires_in: expiresIn,
    });
  } catch (error) {
    console.error("[WordPress OAuth] Token refresh error:", error);
    return sendError(res, "Token refresh failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/wordpress/webhook
 * Receive webhook from WordPress plugin
 */
export async function handleWordPressWebhook(req: Request, res: Response) {
  try {
    const { event, data } = req.body;

    if (!event || !data) {
      return sendError(res, "Missing event or data", 400);
    }

    console.log(`[WordPress Webhook] Received event: ${event}`);

    // Find published blog by post_id or seo_tool_blog_id
    let publishedBlog = null;

    if (data.post_id) {
      publishedBlog = await prisma.publishedBlog.findFirst({
        where: {
          externalPostId: String(data.post_id),
        },
        include: {
          blog: true,
          integration: true,
        },
      });
    } else if (data.seo_tool_blog_id) {
      publishedBlog = await prisma.publishedBlog.findFirst({
        where: {
          blogId: data.seo_tool_blog_id,
          integration: {
            platform: ConnectionPlatform.WORDPRESS,
          },
        },
        include: {
          blog: true,
          integration: true,
        },
      });
    }

    if (!publishedBlog) {
      console.warn(`[WordPress Webhook] Published blog not found for event: ${event}`);
      // Still return success to avoid webhook retries
      return sendSuccess(res, { received: true, message: "Event received but blog not found" });
    }

    // Update status based on event
    switch (event) {
      case "post.published":
        await prisma.publishedBlog.update({
          where: { id: publishedBlog.id },
          data: {
            status: "PUBLISHED",
            publishedAt: new Date(data.timestamp || new Date()),
            externalPostUrl: data.post_url,
            platformResponse: data,
          },
        });
        console.log(`[WordPress Webhook] ✅ Post ${data.post_id} marked as published`);
        break;

      case "post.failed":
        await prisma.publishedBlog.update({
          where: { id: publishedBlog.id },
          data: {
            status: "FAILED",
            lastError: data.error || "Publishing failed",
            platformResponse: data,
          },
        });
        console.log(`[WordPress Webhook] ❌ Post ${data.post_id} marked as failed`);
        break;

      case "post.updated":
        await prisma.publishedBlog.update({
          where: { id: publishedBlog.id },
          data: {
            externalPostUrl: data.post_url,
            platformResponse: data,
            updatedAt: new Date(),
          },
        });
        console.log(`[WordPress Webhook] 📝 Post ${data.post_id} updated`);
        break;

      default:
        console.log(`[WordPress Webhook] ⚠️ Unknown event: ${event}`);
    }

    return sendSuccess(res, { received: true, event, processed: true });
  } catch (error) {
    console.error("[WordPress Webhook] Error processing webhook:", error);
    return sendError(res, "Webhook processing failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/wordpress/generate-key
 * Generate a new integration key for WordPress plugin
 */
export async function generateIntegrationKey(req: Request, res: Response) {
  try {
    const userId = req.body.userId || req.query.userId;
    if (!userId) {
      return sendError(res, "User ID required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId as string);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Generate secure integration key (format: wp_key_xxxx-xxxx-xxxx)
    const keyPrefix = "wp_key_";
    const randomBytes = crypto.randomBytes(16).toString("hex");
    const timestamp = Date.now().toString(36);
    const integrationKey = `${keyPrefix}${timestamp}_${randomBytes}`;

    // Update or create PublishingIntegration with the key
    const integration = await prisma.publishingIntegration.upsert({
      where: {
        userId_platform: {
          userId: databaseUserId,
          platform: ConnectionPlatform.WORDPRESS,
        },
      },
      update: {
        wordpressIntegrationKey: integrationKey,
        wordpressIntegrationKeyCreatedAt: new Date(),
        wordpressConnectionMethod: "PLUGIN",
        isActive: true, // Ensure integration is active when key is generated
        // Preserve autoPublish if it exists, otherwise default to false
        autoPublish: undefined, // Don't overwrite existing value
      },
      create: {
        userId: databaseUserId,
        platform: ConnectionPlatform.WORDPRESS,
        wordpressIntegrationKey: integrationKey,
        wordpressIntegrationKeyCreatedAt: new Date(),
        wordpressConnectionMethod: "PLUGIN",
        isActive: true,
        autoPublish: false, // Default to false for new integrations
        publishAs: "PUBLISH", // Default publish mode
      },
    });

    // Double-check that integration is active (in case of race conditions)
    if (!integration.isActive) {
      await prisma.publishingIntegration.update({
        where: { id: integration.id },
        data: { isActive: true },
      });
      console.log(`[WordPress Integration Key] Activated inactive integration ${integration.id}`);
    }

    console.log(`[WordPress Integration Key] Generated key for user ${databaseUserId}, integration active: ${integration.isActive}`);

    return sendSuccess(res, {
      integrationKey,
      createdAt: integration.wordpressIntegrationKeyCreatedAt,
    });
  } catch (error) {
    console.error("[WordPress Integration Key] Generation error:", error);
    return sendError(res, "Failed to generate integration key", 500, error);
  }
}

/**
 * POST /api/v1/auth/wordpress/validate-key
 * Validate integration key and return access token
 */
export async function validateIntegrationKey(req: Request, res: Response) {
  try {
    const { integrationKey, wordpressSiteUrl } = req.body;

    if (!integrationKey || !wordpressSiteUrl) {
      return sendError(res, "Integration key and WordPress site URL required", 400);
    }

    // Find integration by key
    const integration = await prisma.publishingIntegration.findUnique({
      where: {
        wordpressIntegrationKey: integrationKey,
      },
      include: {
        user: true,
      },
    });

    console.log(`[WordPress Integration Key] Looking for key: ${integrationKey.substring(0, 20)}...`);
    console.log(`[WordPress Integration Key] Found integration:`, integration ? {
      id: integration.id,
      userId: integration.userId,
      isActive: integration.isActive,
      platform: integration.platform,
      key: integration.wordpressIntegrationKey?.substring(0, 20) + '...'
    } : 'null');

    if (!integration) {
      console.log(`[WordPress Integration Key] ❌ Key not found in database`);
      return sendError(res, "Invalid integration key - key not found in database", 401);
    }

    if (!integration.isActive) {
      console.log(`[WordPress Integration Key] ⚠️ Integration found but is inactive - activating it`);
      // Auto-activate the integration when key is validated (user is actively using it)
      await prisma.publishingIntegration.update({
        where: { id: integration.id },
        data: { isActive: true },
      });
      integration.isActive = true; // Update local reference
      console.log(`[WordPress Integration Key] ✅ Integration activated`);
    }

    // Update last used timestamp
    await prisma.publishingIntegration.update({
      where: { id: integration.id },
      data: {
        wordpressIntegrationKeyLastUsedAt: new Date(),
      },
    });

    // Generate access token
    const accessToken = generateAccessToken(integration.userId);
    const refreshToken = generateRefreshToken(integration.userId);
    const expiresIn = 3600 * 24 * 30; // 30 days (longer than OAuth)

    // Store token in database
    const oauthToken = await prisma.wordPressOAuthToken.upsert({
      where: {
        userId_wordpressSiteUrl: {
          userId: integration.userId,
          wordpressSiteUrl: wordpressSiteUrl,
        },
      },
      update: {
        accessToken: encrypt(accessToken),
        refreshToken: encrypt(refreshToken),
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
        isActive: true,
        lastUsedAt: new Date(),
      },
      create: {
        userId: integration.userId,
        wordpressSiteUrl: wordpressSiteUrl,
        accessToken: encrypt(accessToken),
        refreshToken: encrypt(refreshToken),
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
        isActive: true,
        connectedAt: new Date(),
      },
    });

    // Update integration with token reference
    await prisma.publishingIntegration.update({
      where: { id: integration.id },
      data: {
        wordpressOAuthTokenId: oauthToken.id,
        wordpressUrl: wordpressSiteUrl,
        isVerified: true,
        // Ensure autoPublish is set (default to false if null)
        autoPublish: integration.autoPublish ?? false,
        publishAs: integration.publishAs ?? "PUBLISH",
      },
    });

    console.log(`[WordPress Integration Key] ✅ Validated key, token created for user ${integration.userId}`);

    return sendSuccess(res, {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: expiresIn,
      user_id: integration.userId,
    });
  } catch (error) {
    console.error("[WordPress Integration Key] Validation error:", error);
    return sendError(res, "Failed to validate integration key", 500, error);
  }
}

/**
 * DELETE /api/v1/auth/wordpress/revoke-key
 * Revoke (delete) integration key
 */
export async function revokeIntegrationKey(req: Request, res: Response) {
  try {
    const userId = req.body.userId || req.query.userId;
    if (!userId) {
      return sendError(res, "User ID required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId as string);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    await prisma.publishingIntegration.updateMany({
      where: {
        userId: databaseUserId,
        platform: ConnectionPlatform.WORDPRESS,
      },
      data: {
        wordpressIntegrationKey: null,
        wordpressIntegrationKeyCreatedAt: null,
        wordpressIntegrationKeyLastUsedAt: null,
      },
    });

    console.log(`[WordPress Integration Key] Revoked key for user ${databaseUserId}`);

    return sendSuccess(res, { message: "Integration key revoked successfully" });
  } catch (error) {
    console.error("[WordPress Integration Key] Revocation error:", error);
    return sendError(res, "Failed to revoke integration key", 500, error);
  }
}

