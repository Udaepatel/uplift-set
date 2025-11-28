import type { Request, Response } from "express";
import { ConnectionPlatform, PublishStatus } from "@prisma/client";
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
 * Helper: Verify Shopify HMAC signature
 */
function verifyShopifyHMAC(query: any, hmac: string): boolean {
  if (!hmac) return false;

  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!clientSecret) {
    console.error("[Shopify OAuth] SHOPIFY_CLIENT_SECRET not set");
    return false;
  }

  // Remove hmac and signature from query
  const sortedQuery = Object.keys(query)
    .filter((key) => key !== "hmac" && key !== "signature")
    .sort()
    .map((key) => `${key}=${query[key]}`)
    .join("&");

  const calculatedHmac = crypto
    .createHmac("sha256", clientSecret)
    .update(sortedQuery)
    .digest("hex");

  return calculatedHmac === hmac;
}

/**
 * Helper: Normalize shop domain
 */
function normalizeShopDomain(shop: string): string {
  // Remove protocol and trailing slash
  let domain = shop.replace(/^https?:\/\//, "").replace(/\/$/, "");
  
  // Ensure .myshopify.com suffix
  if (!domain.includes(".")) {
    domain = `${domain}.myshopify.com`;
  }
  
  return domain.toLowerCase();
}

/**
 * GET /api/v1/auth/shopify/authorize
 * Initiate Shopify OAuth flow
 */
export async function authorizeShopify(req: Request, res: Response) {
  try {
    const { shop, redirect_uri } = req.query;

    if (!shop) {
      return sendError(res, "Missing shop parameter", 400);
    }

    const clientId = process.env.SHOPIFY_CLIENT_ID;
    if (!clientId) {
      return sendError(res, "Shopify client ID not configured", 500);
    }

    const normalizedShop = normalizeShopDomain(shop as string);
    const scopes = process.env.SHOPIFY_SCOPES || "read_content,write_content";
    const redirectUri = redirect_uri || `${process.env.BACKEND_URL}/api/v1/auth/shopify/callback`;

    // Generate state for CSRF protection
    const state = crypto.randomBytes(32).toString("hex");

    // Build Shopify OAuth URL
    const authUrl = `https://${normalizedShop}/admin/oauth/authorize?` +
      `client_id=${clientId}&` +
      `scope=${encodeURIComponent(scopes)}&` +
      `redirect_uri=${encodeURIComponent(redirectUri as string)}&` +
      `state=${state}`;

    console.log(`[Shopify OAuth] Redirecting to: ${authUrl}`);

    // Store state in session/cookie for verification (simplified - in production use Redis)
    res.cookie("shopify_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600000, // 10 minutes
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error("[Shopify OAuth] Authorization error:", error);
    return sendError(res, "Authorization failed", 500, error);
  }
}

/**
 * GET /api/v1/auth/shopify/callback
 * Handle Shopify OAuth callback
 */
export async function handleShopifyCallback(req: Request, res: Response) {
  try {
    const { code, shop, state, hmac } = req.query;
    const storedState = req.cookies?.shopify_oauth_state;

    if (!code || !shop || !state) {
      return sendError(res, "Missing required OAuth parameters", 400);
    }

    // Verify state (CSRF protection)
    if (state !== storedState) {
      return sendError(res, "Invalid state parameter", 400);
    }

    // Verify HMAC
    const queryParams = { ...req.query };
    if (!verifyShopifyHMAC(queryParams, hmac as string)) {
      return sendError(res, "Invalid HMAC signature", 401);
    }

    const normalizedShop = normalizeShopDomain(shop as string);
    const clientId = process.env.SHOPIFY_CLIENT_ID;
    const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return sendError(res, "Shopify credentials not configured", 500);
    }

    // Exchange code for access token
    const tokenUrl = `https://${normalizedShop}/admin/oauth/access_token`;
    
    const tokenResponse = await axios.post(tokenUrl, {
      client_id: clientId,
      client_secret: clientSecret,
      code: code,
    });

    const { access_token, scope } = tokenResponse.data;

    if (!access_token) {
      return sendError(res, "Failed to obtain access token", 500);
    }

    // Get shop information
    let shopInfo: any = {};
    try {
      const shopResponse = await axios.get(
        `https://${normalizedShop}/admin/api/${process.env.SHOPIFY_API_VERSION || "2024-01"}/shop.json`,
        {
          headers: {
            "X-Shopify-Access-Token": access_token,
          },
        }
      );
      shopInfo = shopResponse.data.shop || {};
    } catch (error) {
      console.warn("[Shopify OAuth] Could not fetch shop info:", error);
    }

    // Get user ID from session or query (for now, we'll need to pass it)
    // In a real implementation, you'd get this from the session
    const userId = req.query.userId as string;
    if (!userId) {
      // Redirect to frontend to get user ID
      const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
      return res.redirect(
        `${frontendUrl}/auth/shopify?code=${code}&shop=${shop}&state=${state}`
      );
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Encrypt and store tokens
    const encryptedAccessToken = encrypt(access_token);
    const expiresIn = 86400; // Shopify tokens typically don't expire, but we'll set a default

    // Upsert OAuth token
    const oauthToken = await prisma.shopifyOAuthToken.upsert({
      where: {
        userId_shopDomain: {
          userId: databaseUserId,
          shopDomain: normalizedShop,
        },
      },
      update: {
        accessToken: encryptedAccessToken,
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
        isActive: true,
        lastUsedAt: new Date(),
        shopName: shopInfo.name,
        shopEmail: shopInfo.email,
        planName: shopInfo.plan_name,
      },
      create: {
        userId: databaseUserId,
        shopDomain: normalizedShop,
        accessToken: encryptedAccessToken,
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
        isActive: true,
        connectedAt: new Date(),
        shopName: shopInfo.name,
        shopEmail: shopInfo.email,
        planName: shopInfo.plan_name,
      },
    });

    // Update or create PublishingIntegration with OAuth connection
    await prisma.publishingIntegration.upsert({
      where: {
        userId_platform: {
          userId: databaseUserId,
          platform: ConnectionPlatform.SHOPIFY,
        },
      },
      update: {
        shopifyConnectionMethod: "OAUTH",
        shopifyOAuthTokenId: oauthToken.id,
        shopifyShopDomain: normalizedShop,
        isActive: true,
        isVerified: true,
      },
      create: {
        userId: databaseUserId,
        platform: ConnectionPlatform.SHOPIFY,
        shopifyConnectionMethod: "OAUTH",
        shopifyOAuthTokenId: oauthToken.id,
        shopifyShopDomain: normalizedShop,
        isActive: true,
        isVerified: true,
      },
    });

    // Clear state cookie
    res.clearCookie("shopify_oauth_state");

    // Redirect to frontend success page (publish console)
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(`${frontendUrl}/dashboard/publish-console?shopify_connected=true&tab=shopify`);
  } catch (error: any) {
    console.error("[Shopify OAuth] Callback error:", error);
    return sendError(res, "Callback processing failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/shopify/refresh
 * Refresh Shopify access token (if needed)
 */
export async function refreshShopifyToken(req: Request, res: Response) {
  try {
    const { refresh_token, shop } = req.body;

    if (!refresh_token || !shop) {
      return sendError(res, "Missing refresh_token or shop", 400);
    }

    const normalizedShop = normalizeShopDomain(shop);

    // Find token in database
    const tokens = await prisma.shopifyOAuthToken.findMany({
      where: {
        shopDomain: normalizedShop,
        isActive: true,
      },
    });

    // Find matching refresh token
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
      return sendError(res, "Invalid refresh token", 401);
    }

    // Note: Shopify tokens typically don't expire, but if they do, refresh here
    // For now, we'll just update lastUsedAt
    await prisma.shopifyOAuthToken.update({
      where: { id: tokenRecord.id },
      data: { lastUsedAt: new Date() },
    });

    const accessToken = decrypt(tokenRecord.accessToken);

    return sendSuccess(res, {
      access_token: accessToken,
      expires_in: 86400, // Default expiration
    });
  } catch (error: any) {
    console.error("[Shopify OAuth] Token refresh error:", error);
    return sendError(res, "Token refresh failed", 500, error);
  }
}

/**
 * POST /api/v1/auth/shopify/webhook
 * Handle webhooks from Shopify
 */
export async function handleShopifyWebhook(req: Request, res: Response) {
  try {
    const hmac = req.headers["x-shopify-hmac-sha256"] as string;
    const shop = req.headers["x-shopify-shop-domain"] as string;
    const topic = req.headers["x-shopify-topic"] as string;

    if (!hmac || !shop) {
      return sendError(res, "Missing webhook headers", 400);
    }

    // Verify webhook HMAC
    const webhookSecret = process.env.SHOPIFY_WEBHOOK_SECRET;
    if (webhookSecret) {
      const calculatedHmac = crypto
        .createHmac("sha256", webhookSecret)
        .update(JSON.stringify(req.body))
        .digest("base64");

      if (calculatedHmac !== hmac) {
        return sendError(res, "Invalid webhook HMAC", 401);
      }
    }

    const { id, article_id, blog_id } = req.body;

    console.log(`[Shopify Webhook] Received ${topic} for shop ${shop}`);

    // Handle different webhook topics
    switch (topic) {
      case "articles/create":
      case "articles/update":
        // Find published blog by article_id
        const publishedBlog = await prisma.publishedBlog.findFirst({
          where: {
            externalPostId: String(article_id || id),
            platform: ConnectionPlatform.SHOPIFY,
          },
          include: {
            blog: true,
            integration: true,
          },
        });

        if (publishedBlog) {
          await prisma.publishedBlog.update({
            where: { id: publishedBlog.id },
            data: {
              status: PublishStatus.PUBLISHED,
              publishedAt: new Date(),
              externalPostUrl: req.body.url || publishedBlog.externalPostUrl,
              externalPostId: String(article_id || id),
            },
          });
          console.log(`[Shopify Webhook] ✅ Article ${article_id} updated`);
        }
        break;

      case "articles/delete":
        // Mark as failed/lost
        const deletedBlog = await prisma.publishedBlog.findFirst({
          where: {
            externalPostId: String(article_id || id),
            platform: ConnectionPlatform.SHOPIFY,
          },
        });

        if (deletedBlog) {
          await prisma.publishedBlog.update({
            where: { id: deletedBlog.id },
            data: {
              status: PublishStatus.FAILED,
              lastError: "Article deleted from Shopify",
            },
          });
          console.log(`[Shopify Webhook] ⚠️ Article ${article_id} deleted`);
        }
        break;

      default:
        console.log(`[Shopify Webhook] Unhandled topic: ${topic}`);
    }

    return sendSuccess(res, { received: true });
  } catch (error: any) {
    console.error("[Shopify Webhook] Error processing webhook:", error);
    return sendError(res, "Webhook processing failed", 500, error);
  }
}

