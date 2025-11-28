import { ConnectionPlatform, PublishAs, PublishStatus } from "@prisma/client";
import axios from "axios";
import { prisma } from "../config/db.config";
import { decrypt, encrypt, isEncrypted } from "../utils/encryption";
import {
  publishToWordPress,
  testWordPressConnection,
} from "../utils/wordpress-publisher";
import {
  publishToShopify,
  testShopifyConnection,
} from "../utils/shopify-publisher";
import {
  publishToWebflow,
  testWebflowConnection,
} from "../utils/webflow-publisher";
import {
  publishToFramer,
  testFramerConnection,
} from "../utils/framer-publisher";
import {
  publishToCustomApi,
  testCustomApiConnection,
} from "../utils/custom-api-publisher";
import {
  publishToWix,
  testWixConnection,
} from "../utils/wix-publisher";
import {
  publishToReddit,
  testRedditConnection,
} from "../utils/reddit-publisher";
import {
  publishToMedium,
  testMediumConnection,
} from "../utils/medium-publisher";
import type {
  PublishResult,
  BlogPublishData,
  PublishingIntegrationData,
  RetryConfig,
} from "../types/publishing.types";

export class PublishingService {
  private defaultRetryConfig: RetryConfig = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 10000,
    backoffMultiplier: 2,
  };

  /**
   * Main entry point for publishing a blog to a platform
   */
  async publishBlog(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    console.log(
      `[PublishingService] Publishing blog ${blog.id} to ${integration.platform}`
    );

    // Validate integration
    if (!integration.isActive) {
      return {
        success: false,
        error: `Integration for ${integration.platform} is not active`,
      };
    }

    // Determine publish status based on integration settings
    const targetStatus =
      integration.publishAs === PublishAs.PUBLISH ? "publish" : "draft";

    // Update blog status if needed
    const blogWithStatus = {
      ...blog,
      status: targetStatus,
    };

    try {
      let result: PublishResult;

      // Route to appropriate platform publisher
      switch (integration.platform) {
        case ConnectionPlatform.WORDPRESS:
          result = await this.publishToWordPress(blogWithStatus, integration);
          break;
        case ConnectionPlatform.SHOPIFY:
          result = await this.publishToShopify(blogWithStatus, integration);
          break;
        case ConnectionPlatform.WEBFLOW:
          result = await this.publishToWebflow(blogWithStatus, integration);
          break;
        case ConnectionPlatform.FRAMER:
          result = await this.publishToFramer(blogWithStatus, integration);
          break;
        case ConnectionPlatform.CUSTOM_API:
          result = await this.publishToCustomApi(blogWithStatus, integration);
          break;
        case ConnectionPlatform.WIX:
          result = await this.publishToWix(blogWithStatus, integration);
          break;
        case ConnectionPlatform.REDDIT:
          result = await this.publishToReddit(blogWithStatus, integration);
          break;
        case ConnectionPlatform.MEDIUM:
          result = await this.publishToMedium(blogWithStatus, integration);
          break;
        default:
          return {
            success: false,
            error: `Unsupported platform: ${integration.platform}`,
          };
      }

      return result;
    } catch (error: any) {
      console.error(
        `[PublishingService] Error publishing to ${integration.platform}:`,
        error
      );
      return {
        success: false,
        error: error.message || "Unknown error occurred",
      };
    }
  }

  /**
   * Publish blog with retry logic
   */
  async publishBlogWithRetry(
    blog: BlogPublishData,
    integration: PublishingIntegrationData,
    retryConfig?: Partial<RetryConfig>
  ): Promise<PublishResult> {
    const config = { ...this.defaultRetryConfig, ...retryConfig };
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      if (attempt > 0) {
        const delay = Math.min(
          config.initialDelayMs * Math.pow(config.backoffMultiplier, attempt - 1),
          config.maxDelayMs
        );
        console.log(
          `[PublishingService] Retry attempt ${attempt} after ${delay}ms`
        );
        await this.delay(delay);
      }

      try {
        const result = await this.publishBlog(blog, integration);
        if (result.success) {
          return result;
        }
        lastError = new Error(result.error || "Publish failed");
      } catch (error: any) {
        lastError = error;
      }
    }

    return {
      success: false,
      error: lastError?.message || "Failed after all retry attempts",
    };
  }

  /**
   * Test connection to a platform
   */
  async testConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    try {
      switch (integration.platform) {
        case ConnectionPlatform.WORDPRESS:
          return await this.testWordPressConnection(integration);
        case ConnectionPlatform.SHOPIFY:
          return await this.testShopifyConnection(integration);
        case ConnectionPlatform.WEBFLOW:
          return await this.testWebflowConnection(integration);
        case ConnectionPlatform.FRAMER:
          return await this.testFramerConnection(integration);
        case ConnectionPlatform.CUSTOM_API:
          return await this.testCustomApiConnection(integration);
        case ConnectionPlatform.WIX:
          return await this.testWixConnection(integration);
        case ConnectionPlatform.REDDIT:
          return await this.testRedditConnection(integration);
        case ConnectionPlatform.MEDIUM:
          return await this.testMediumConnection(integration);
        default:
          return {
            success: false,
            error: `Unsupported platform: ${integration.platform}`,
          };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Connection test failed",
      };
    }
  }

  /**
   * Platform-specific publish methods
   */
  private async publishToWordPress(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.wordpressUrl) {
      throw new Error("WordPress URL is missing");
    }

    // Check if using plugin or REST API
    const connectionMethod = integration.wordpressConnectionMethod || "REST_API";

    if (connectionMethod === "PLUGIN") {
      // Use OAuth token from WordPressOAuthToken
      if (!integration.wordpressOAuthTokenId) {
        throw new Error("WordPress OAuth token is missing");
      }

      // Get OAuth token from database
      const oauthToken = await prisma.wordPressOAuthToken.findUnique({
        where: { id: integration.wordpressOAuthTokenId },
      });

      if (!oauthToken || !oauthToken.isActive) {
        throw new Error("WordPress OAuth token not found or inactive");
      }

      // Check if token is expired
      if (oauthToken.tokenExpiresAt && oauthToken.tokenExpiresAt < new Date()) {
        throw new Error("WordPress OAuth token has expired. Please reconnect.");
      }

      // Decrypt access token
      const accessToken = decrypt(oauthToken.accessToken);

      // Update last used timestamp
      await prisma.wordPressOAuthToken.update({
        where: { id: oauthToken.id },
        data: { lastUsedAt: new Date() },
      });

      return await publishToWordPress(blog, {
        websiteUrl: integration.wordpressUrl,
        accessToken: accessToken,
        connectionMethod: "PLUGIN",
      });
    } else {
      // Use REST API (legacy)
      if (!integration.wordpressUsername) {
        throw new Error("WordPress username is missing");
      }

      // Decrypt password
      const password = integration.wordpressPassword
        ? isEncrypted(integration.wordpressPassword)
          ? decrypt(integration.wordpressPassword)
          : integration.wordpressPassword
        : null;

      if (!password) {
        throw new Error("WordPress password is missing");
      }

      return await publishToWordPress(blog, {
        websiteUrl: integration.wordpressUrl,
        username: integration.wordpressUsername,
        appPassword: password,
        connectionMethod: "REST_API",
      });
    }
  }

  private async publishToShopify(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.shopifyShopDomain) {
      throw new Error("Shopify shop domain is missing");
    }

    // Check if using OAuth or API Key
    const connectionMethod = integration.shopifyConnectionMethod || "API_KEY";

    if (connectionMethod === "OAUTH") {
      // Use OAuth token from ShopifyOAuthToken
      if (!integration.shopifyOAuthTokenId) {
        throw new Error("Shopify OAuth token is missing");
      }

      // Get OAuth token from database
      const oauthToken = await prisma.shopifyOAuthToken.findUnique({
        where: { id: integration.shopifyOAuthTokenId },
      });

      if (!oauthToken || !oauthToken.isActive) {
        throw new Error("Shopify OAuth token not found or inactive");
      }

      // Check if token is expired (Shopify tokens typically don't expire, but check anyway)
      if (oauthToken.tokenExpiresAt && oauthToken.tokenExpiresAt < new Date()) {
        throw new Error("Shopify OAuth token has expired. Please reconnect.");
      }

      // Decrypt access token
      const accessToken = decrypt(oauthToken.accessToken);

      // Update last used timestamp
      await prisma.shopifyOAuthToken.update({
        where: { id: oauthToken.id },
        data: { lastUsedAt: new Date() },
      });

      return await publishToShopify(blog, {
        shopDomain: integration.shopifyShopDomain,
        oauthAccessToken: accessToken,
        connectionMethod: "OAUTH",
        apiVersion: integration.shopifyApiVersion || "2024-01",
        blogId: integration.shopifyBlogId,
      });
    } else {
      // Use API Key (legacy)
      if (!integration.shopifyAccessToken) {
        throw new Error("Shopify access token is missing");
      }

      const accessToken = integration.shopifyAccessToken
        ? isEncrypted(integration.shopifyAccessToken)
          ? decrypt(integration.shopifyAccessToken)
          : integration.shopifyAccessToken
        : null;

      if (!accessToken) {
        throw new Error("Shopify access token is missing");
      }

      return await publishToShopify(blog, {
        shopDomain: integration.shopifyShopDomain,
        accessToken,
        connectionMethod: "API_KEY",
        apiVersion: integration.shopifyApiVersion || "2024-01",
        blogId: integration.shopifyBlogId,
      });
    }
  }

  private async publishToWebflow(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.webflowSiteId) {
      throw new Error("Webflow site ID is missing");
    }

    const connectionMethod = integration.webflowConnectionMethod || "API_KEY";

    if (connectionMethod === "OAUTH") {
      if (!integration.webflowOAuthTokenId) {
        throw new Error("Webflow OAuth token is missing");
      }
      const oauthToken = await prisma.webflowOAuthToken.findUnique({
        where: { id: integration.webflowOAuthTokenId },
      });
      if (!oauthToken || !oauthToken.isActive) {
        throw new Error("Webflow OAuth token not found or inactive");
      }
      if (oauthToken.tokenExpiresAt && oauthToken.tokenExpiresAt < new Date()) {
        throw new Error("Webflow OAuth token has expired. Please reconnect.");
      }
      const accessToken = decrypt(oauthToken.accessToken);
      await prisma.webflowOAuthToken.update({
        where: { id: oauthToken.id },
        data: { lastUsedAt: new Date() },
      });
      return await publishToWebflow(blog, {
        siteId: integration.webflowSiteId,
        oauthAccessToken: accessToken,
        connectionMethod: "OAUTH",
        collectionId: integration.webflowCollectionId,
      });
    } else {
      // API Key (legacy) method
      if (!integration.webflowApiKey) {
        throw new Error("Webflow API key is missing");
      }
      const apiKey = isEncrypted(integration.webflowApiKey)
        ? decrypt(integration.webflowApiKey)
        : integration.webflowApiKey;
      return await publishToWebflow(blog, {
        siteId: integration.webflowSiteId,
        apiKey: apiKey,
        connectionMethod: "API_KEY",
        collectionId: integration.webflowCollectionId,
      });
    }
  }

  private async publishToFramer(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.framerProjectId || !integration.framerApiKey) {
      throw new Error("Framer credentials are missing");
    }

    const apiKey = integration.framerApiKey
      ? isEncrypted(integration.framerApiKey)
        ? decrypt(integration.framerApiKey)
        : integration.framerApiKey
      : null;

    if (!apiKey) {
      throw new Error("Framer API key is missing");
    }

    return await publishToFramer(blog, {
      projectId: integration.framerProjectId,
      apiKey,
      collectionName: integration.framerCollectionName,
    });
  }

  private async publishToCustomApi(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.customApiUrl) {
      throw new Error("Custom API URL is missing");
    }

    const apiKey = integration.customApiKey
      ? isEncrypted(integration.customApiKey)
        ? decrypt(integration.customApiKey)
        : integration.customApiKey
      : null;

    const apiSecret = integration.customApiSecret
      ? isEncrypted(integration.customApiSecret)
        ? decrypt(integration.customApiSecret)
        : integration.customApiSecret
      : null;

    return await publishToCustomApi(blog, {
      url: integration.customApiUrl,
      method: (integration.customApiMethod || "POST") as "POST" | "PUT" | "PATCH",
      authType: (integration.customApiAuthType || "bearer") as
        | "bearer"
        | "basic"
        | "apikey"
        | "oauth",
      apiKey,
      apiSecret,
      headers: integration.customApiHeaders || {},
      payloadMapping: integration.customApiPayloadMapping,
      responseMapping: integration.customApiResponseMapping,
    });
  }

  private async publishToWix(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.wixSiteId) {
      throw new Error("Wix site ID is missing");
    }

    if (!integration.wixOAuthTokenId) {
      throw new Error("Wix OAuth token is missing");
    }

    // Get OAuth token from database
    const oauthToken = await prisma.wixOAuthToken.findUnique({
      where: { id: integration.wixOAuthTokenId },
    });

    if (!oauthToken || !oauthToken.isActive) {
      throw new Error("Wix OAuth token not found or inactive");
    }

    // Check if token is expired
    if (oauthToken.tokenExpiresAt && oauthToken.tokenExpiresAt < new Date()) {
      throw new Error("Wix OAuth token has expired. Please reconnect.");
    }

    // Decrypt access token
    const accessToken = decrypt(oauthToken.accessToken);

    // Update last used timestamp
    await prisma.wixOAuthToken.update({
      where: { id: oauthToken.id },
      data: { lastUsedAt: new Date() },
    });

    return await publishToWix(blog, {
      siteId: integration.wixSiteId,
      oauthAccessToken: accessToken,
      collectionId: integration.wixCollectionId,
    });
  }

  private async publishToReddit(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.redditOAuthTokenId) {
      throw new Error("Reddit OAuth token is missing");
    }

    const oauthToken = await prisma.redditOAuthToken.findUnique({
      where: { id: integration.redditOAuthTokenId },
    });

    if (!oauthToken || !oauthToken.isActive) {
      throw new Error("Reddit OAuth token not found or inactive");
    }

    if (oauthToken.tokenExpiresAt && oauthToken.tokenExpiresAt < new Date()) {
      throw new Error("Reddit OAuth token has expired. Please reconnect.");
    }

    const accessToken = decrypt(oauthToken.accessToken);

    await prisma.redditOAuthToken.update({
      where: { id: oauthToken.id },
      data: { lastUsedAt: new Date() },
    });

    return await publishToReddit(blog, {
      accessToken: oauthToken.accessToken, // Pass encrypted token, publisher will decrypt
      subreddit: integration.redditSubreddit || undefined,
      userAgent: process.env.REDDIT_USER_AGENT,
    });
  }

  private async publishToMedium(
    blog: BlogPublishData,
    integration: PublishingIntegrationData
  ): Promise<PublishResult> {
    if (!integration.mediumOAuthTokenId) {
      throw new Error("Medium OAuth token is missing");
    }

    const oauthToken = await prisma.mediumOAuthToken.findUnique({
      where: { id: integration.mediumOAuthTokenId },
    });

    if (!oauthToken || !oauthToken.isActive) {
      throw new Error("Medium OAuth token not found or inactive");
    }

    if (oauthToken.tokenExpiresAt && oauthToken.tokenExpiresAt < new Date()) {
      throw new Error("Medium OAuth token has expired. Please reconnect.");
    }

    const accessToken = decrypt(oauthToken.accessToken);

    await prisma.mediumOAuthToken.update({
      where: { id: oauthToken.id },
      data: { lastUsedAt: new Date() },
    });

    return await publishToMedium(blog, {
      accessToken: oauthToken.accessToken,
      publicationId: integration.mediumPublicationId || undefined,
    });
  }

  /**
   * Platform-specific connection test methods
   */
  private async testWordPressConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.wordpressUrl) {
      return { success: false, error: "WordPress URL is missing" };
    }

    const connectionMethod = integration.wordpressConnectionMethod || "REST_API";

    if (connectionMethod === "PLUGIN") {
      // Test plugin connection
      if (!integration.wordpressOAuthTokenId) {
        return {
          success: false,
          error: "WordPress OAuth token is missing",
        };
      }

      try {
        const oauthToken = await prisma.wordPressOAuthToken.findUnique({
          where: { id: integration.wordpressOAuthTokenId },
        });

        if (!oauthToken || !oauthToken.isActive) {
          return {
            success: false,
            error: "WordPress OAuth token not found or inactive",
          };
        }

        // Test connection by calling plugin status endpoint
        const accessToken = decrypt(oauthToken.accessToken);
        const response = await axios.get(
          `${integration.wordpressUrl}/wp-json/seo-tool/v1/test`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            timeout: 10000,
          }
        );

        if (response.status === 200) {
          return { success: true };
        }

        return {
          success: false,
          error: "Connection test failed",
        };
      } catch (error: any) {
        return {
          success: false,
          error:
            error.response?.data?.message ||
            error.message ||
            "Failed to test WordPress plugin connection",
        };
      }
    } else {
      // Test REST API connection (legacy)
      if (!integration.wordpressUsername) {
        return {
          success: false,
          error: "WordPress username is missing",
        };
      }

      const password = integration.wordpressPassword
        ? isEncrypted(integration.wordpressPassword)
          ? decrypt(integration.wordpressPassword)
          : integration.wordpressPassword
        : null;

      if (!password) {
        return {
          success: false,
          error: "WordPress password is missing",
        };
      }

      return await testWordPressConnection({
        websiteUrl: integration.wordpressUrl,
        username: integration.wordpressUsername,
        appPassword: password,
      });
    }
  }

  private async testShopifyConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.shopifyShopDomain) {
      return { success: false, error: "Shopify shop domain is missing" };
    }

    const connectionMethod = integration.shopifyConnectionMethod || "API_KEY";

    if (connectionMethod === "OAUTH") {
      // Test OAuth connection
      if (!integration.shopifyOAuthTokenId) {
        return {
          success: false,
          error: "Shopify OAuth token is missing",
        };
      }

      try {
        const oauthToken = await prisma.shopifyOAuthToken.findUnique({
          where: { id: integration.shopifyOAuthTokenId },
        });

        if (!oauthToken || !oauthToken.isActive) {
          return {
            success: false,
            error: "Shopify OAuth token not found or inactive",
          };
        }

        // Test connection by calling Shopify API
        const accessToken = decrypt(oauthToken.accessToken);
        const axios = (await import("axios")).default;
        const response = await axios.get(
          `https://${integration.shopifyShopDomain}/admin/api/${integration.shopifyApiVersion || "2024-01"}/shop.json`,
          {
            headers: {
              "X-Shopify-Access-Token": accessToken,
            },
            timeout: 10000,
          }
        );

        if (response.status === 200) {
          return { success: true };
        }

        return {
          success: false,
          error: "Connection test failed",
        };
      } catch (error: any) {
        return {
          success: false,
          error:
            error.response?.data?.errors
              ? JSON.stringify(error.response.data.errors)
              : error.message || "Failed to test Shopify OAuth connection",
        };
      }
    } else {
      // Test API Key connection (legacy)
      if (!integration.shopifyAccessToken) {
        return { success: false, error: "Shopify access token is missing" };
      }

      const accessToken = integration.shopifyAccessToken
        ? isEncrypted(integration.shopifyAccessToken)
          ? decrypt(integration.shopifyAccessToken)
          : integration.shopifyAccessToken
        : null;

      if (!accessToken) {
        return { success: false, error: "Shopify access token is missing" };
      }

      return await testShopifyConnection({
        shopDomain: integration.shopifyShopDomain,
        accessToken,
        connectionMethod: "API_KEY",
        apiVersion: integration.shopifyApiVersion || "2024-01",
        blogId: integration.shopifyBlogId,
      });
    }
  }

  private async testWebflowConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.webflowSiteId) {
      return { success: false, error: "Webflow site ID is missing" };
    }

    const connectionMethod = integration.webflowConnectionMethod || "API_KEY";

    if (connectionMethod === "OAUTH") {
      if (!integration.webflowOAuthTokenId) {
        return { success: false, error: "Webflow OAuth token is missing" };
      }
      try {
        const oauthToken = await prisma.webflowOAuthToken.findUnique({
          where: { id: integration.webflowOAuthTokenId },
        });
        if (!oauthToken || !oauthToken.isActive) {
          return { success: false, error: "Webflow OAuth token not found or inactive" };
        }
        const accessToken = decrypt(oauthToken.accessToken);
        const response = await axios.get(
          `https://api.webflow.com/v2/sites/${integration.webflowSiteId}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            timeout: 10000,
          }
        );
        if (response.status === 200) {
          return { success: true };
        }
        return { success: false, error: "Connection test failed" };
      } catch (error: any) {
        return {
          success: false,
          error: error.response?.data?.message || error.message || "Failed to test Webflow OAuth connection",
        };
      }
    } else {
      // API Key (legacy) method
      if (!integration.webflowApiKey) {
        return { success: false, error: "Webflow API key is missing" };
      }
      const apiKey = isEncrypted(integration.webflowApiKey)
        ? decrypt(integration.webflowApiKey)
        : integration.webflowApiKey;
      return await testWebflowConnection({
        siteId: integration.webflowSiteId,
        apiKey: apiKey,
        connectionMethod: "API_KEY",
        collectionId: integration.webflowCollectionId,
      });
    }
  }

  private async testFramerConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.framerProjectId || !integration.framerApiKey) {
      return { success: false, error: "Framer credentials are missing" };
    }

    const apiKey = integration.framerApiKey
      ? isEncrypted(integration.framerApiKey)
        ? decrypt(integration.framerApiKey)
        : integration.framerApiKey
      : null;

    if (!apiKey) {
      return { success: false, error: "Framer API key is missing" };
    }

    return await testFramerConnection({
      projectId: integration.framerProjectId,
      apiKey,
      collectionName: integration.framerCollectionName,
    });
  }

  private async testCustomApiConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.customApiUrl) {
      return { success: false, error: "Custom API URL is missing" };
    }

    const apiKey = integration.customApiKey
      ? isEncrypted(integration.customApiKey)
        ? decrypt(integration.customApiKey)
        : integration.customApiKey
      : null;

    const apiSecret = integration.customApiSecret
      ? isEncrypted(integration.customApiSecret)
        ? decrypt(integration.customApiSecret)
        : integration.customApiSecret
      : null;

    return await testCustomApiConnection({
      url: integration.customApiUrl,
      method: (integration.customApiMethod || "POST") as "POST" | "PUT" | "PATCH",
      authType: (integration.customApiAuthType || "bearer") as
        | "bearer"
        | "basic"
        | "apikey"
        | "oauth",
      apiKey,
      apiSecret,
      headers: integration.customApiHeaders || {},
      payloadMapping: integration.customApiPayloadMapping,
      responseMapping: integration.customApiResponseMapping,
    });
  }

  private async testWixConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.wixSiteId) {
      return { success: false, error: "Wix site ID is missing" };
    }

    if (!integration.wixOAuthTokenId) {
      return { success: false, error: "Wix OAuth token is missing" };
    }

    try {
      const oauthToken = await prisma.wixOAuthToken.findUnique({
        where: { id: integration.wixOAuthTokenId },
      });

      if (!oauthToken || !oauthToken.isActive) {
        return { success: false, error: "Wix OAuth token not found or inactive" };
      }

      const accessToken = decrypt(oauthToken.accessToken);

      return await testWixConnection({
        siteId: integration.wixSiteId,
        oauthAccessToken: accessToken,
        collectionId: integration.wixCollectionId,
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || "Failed to test Wix connection",
      };
    }
  }

  private async testRedditConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.redditOAuthTokenId) {
      return { success: false, error: "Reddit OAuth token is missing" };
    }

    try {
      const oauthToken = await prisma.redditOAuthToken.findUnique({
        where: { id: integration.redditOAuthTokenId },
      });

      if (!oauthToken || !oauthToken.isActive) {
        return { success: false, error: "Reddit OAuth token not found or inactive" };
      }

      return await testRedditConnection({
        accessToken: oauthToken.accessToken, // Pass encrypted token, publisher will decrypt
        subreddit: integration.redditSubreddit || undefined,
        userAgent: process.env.REDDIT_USER_AGENT,
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || "Failed to test Reddit connection",
      };
    }
  }

  private async testMediumConnection(
    integration: PublishingIntegrationData
  ): Promise<{ success: boolean; error?: string }> {
    if (!integration.mediumOAuthTokenId) {
      return { success: false, error: "Medium OAuth token is missing" };
    }

    try {
      const oauthToken = await prisma.mediumOAuthToken.findUnique({
        where: { id: integration.mediumOAuthTokenId },
      });

      if (!oauthToken || !oauthToken.isActive) {
        return { success: false, error: "Medium OAuth token not found or inactive" };
      }

      return await testMediumConnection({
        accessToken: oauthToken.accessToken, // Pass encrypted token, publisher will decrypt
        publicationId: integration.mediumPublicationId || undefined,
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || error.message || "Failed to test Medium connection",
      };
    }
  }

  /**
   * Helper: Delay execution
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

