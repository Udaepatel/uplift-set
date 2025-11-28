import { ConnectionPlatform, PublishStatus } from "@prisma/client";
import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { updateBlogUrl } from "../config/pinecone.config";
import { PublishingService } from "../services/publishing.service";
import { encrypt } from "../utils/encryption";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import {
  CONNECT_PUBLISHING_INTEGRATION,
  GET_PUBLISHED_BLOGS,
  PUBLISH_BLOG,
  TEST_CONNECTION,
  UPDATE_PUBLISHING_INTEGRATION,
} from "../validators/publishing.validation";

import { getDatabaseUserId } from "../utils/user.utils";

const publishingService = new PublishingService();

/**
 * Connect a publishing integration
 */
export async function connectIntegration(req: Request, res: Response) {
  try {
    const body = CONNECT_PUBLISHING_INTEGRATION.parse(req.body);

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(body.userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Validate platform-specific fields
    const validationError = validatePlatformFields(body);
    if (validationError) {
      return sendError(res, validationError, 400);
    }

    // Prepare integration data - use database User.id
    const integrationData: any = {
      userId: databaseUserId, // Use database User.id instead of Clerk ID
      platform: body.platform,
      isActive: true,
      autoPublish: body.autoPublish || false,
      publishAs: body.publishAs || "PUBLISH",
      connectionName: body.connectionName,
    };

    // Add platform-specific fields
    switch (body.platform) {
      case ConnectionPlatform.WORDPRESS:
        if (
          body.wordpressUrl &&
          body.wordpressUsername &&
          body.wordpressPassword
        ) {
          integrationData.wordpressUrl = body.wordpressUrl;
          integrationData.wordpressUsername = body.wordpressUsername;
          integrationData.wordpressPassword = encrypt(body.wordpressPassword);
        }
        break;
      case ConnectionPlatform.SHOPIFY:
        if (body.shopifyShopDomain && body.shopifyAccessToken) {
          integrationData.shopifyShopDomain = body.shopifyShopDomain;
          integrationData.shopifyAccessToken = encrypt(body.shopifyAccessToken);
          integrationData.shopifyApiVersion =
            body.shopifyApiVersion || "2024-01";
          integrationData.shopifyBlogId = body.shopifyBlogId;
        }
        break;
      case ConnectionPlatform.WEBFLOW:
        if (body.webflowSiteId && body.webflowApiKey) {
          integrationData.webflowSiteId = body.webflowSiteId;
          integrationData.webflowApiKey = encrypt(body.webflowApiKey);
          integrationData.webflowCollectionId = body.webflowCollectionId;
        }
        break;
      case ConnectionPlatform.FRAMER:
        if (body.framerProjectId && body.framerApiKey) {
          integrationData.framerProjectId = body.framerProjectId;
          integrationData.framerApiKey = encrypt(body.framerApiKey);
          integrationData.framerCollectionName = body.framerCollectionName;
        }
        break;
      case ConnectionPlatform.CUSTOM_API:
        if (body.customApiUrl) {
          integrationData.customApiUrl = body.customApiUrl;
          if (body.customApiKey) {
            integrationData.customApiKey = encrypt(body.customApiKey);
          }
          if (body.customApiSecret) {
            integrationData.customApiSecret = encrypt(body.customApiSecret);
          }
          integrationData.customApiMethod = body.customApiMethod || "POST";
          integrationData.customApiAuthType =
            body.customApiAuthType || "bearer";
          integrationData.customApiHeaders = body.customApiHeaders;
          integrationData.customApiPayloadMapping =
            body.customApiPayloadMapping;
          integrationData.customApiResponseMapping =
            body.customApiResponseMapping;
        }
        break;
    }

    // Upsert integration (create or update)
    const integration = await prisma.publishingIntegration.upsert({
      where: {
        userId_platform: {
          userId: databaseUserId, // Use database User.id instead of Clerk ID
          platform: body.platform,
        },
      },
      create: integrationData,
      update: {
        ...integrationData,
        updatedAt: new Date(),
      },
    });

    // Test connection
    try {
      const testResult = await publishingService.testConnection(
        integration as any
      );
      await prisma.publishingIntegration.update({
        where: { id: integration.id },
        data: {
          isVerified: testResult.success,
          lastError: testResult.error || null,
          lastErrorAt: testResult.error ? new Date() : null,
        },
      });
    } catch (testError: any) {
      console.error("Connection test failed:", testError);
    }

    return sendSuccess(res, { integration }, "Success", 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    console.error("Error connecting integration:", error);
    return sendError(res, "Failed to connect integration", 500);
  }
}

/**
 * Update a publishing integration
 */
export async function updateIntegration(req: Request, res: Response) {
  try {
    const body = UPDATE_PUBLISHING_INTEGRATION.parse(req.body);
    const { integrationId } = req.params;
    const { userId } = req.body;

    if (!integrationId) {
      return sendError(res, "Integration ID is required", 400);
    }

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Get existing integration
    const existing = await prisma.publishingIntegration.findUnique({
      where: { id: integrationId },
    });

    if (!existing) {
      return sendError(res, "Integration not found", 404);
    }

    // Verify user owns this integration
    if (existing.userId !== databaseUserId) {
      return sendError(res, "Unauthorized", 403);
    }

    // Prepare update data
    const updateData: any = {};

    if (body.connectionName !== undefined)
      updateData.connectionName = body.connectionName;
    if (body.autoPublish !== undefined)
      updateData.autoPublish = body.autoPublish;
    if (body.publishAs !== undefined) updateData.publishAs = body.publishAs;

    // Update platform-specific fields
    if (body.platform === ConnectionPlatform.WORDPRESS) {
      if (body.wordpressUrl) updateData.wordpressUrl = body.wordpressUrl;
      if (body.wordpressUsername)
        updateData.wordpressUsername = body.wordpressUsername;
      if (body.wordpressPassword)
        updateData.wordpressPassword = encrypt(body.wordpressPassword);
    } else if (body.platform === ConnectionPlatform.SHOPIFY) {
      if (body.shopifyShopDomain)
        updateData.shopifyShopDomain = body.shopifyShopDomain;
      if (body.shopifyAccessToken)
        updateData.shopifyAccessToken = encrypt(body.shopifyAccessToken);
      if (body.shopifyApiVersion)
        updateData.shopifyApiVersion = body.shopifyApiVersion;
      if (body.shopifyBlogId !== undefined)
        updateData.shopifyBlogId = body.shopifyBlogId;
    } else if (body.platform === ConnectionPlatform.WEBFLOW) {
      if (body.webflowSiteId) updateData.webflowSiteId = body.webflowSiteId;
      if (body.webflowApiKey)
        updateData.webflowApiKey = encrypt(body.webflowApiKey);
      if (body.webflowCollectionId !== undefined)
        updateData.webflowCollectionId = body.webflowCollectionId;
    } else if (body.platform === ConnectionPlatform.FRAMER) {
      if (body.framerProjectId)
        updateData.framerProjectId = body.framerProjectId;
      if (body.framerApiKey)
        updateData.framerApiKey = encrypt(body.framerApiKey);
      if (body.framerCollectionName !== undefined)
        updateData.framerCollectionName = body.framerCollectionName;
    } else if (body.platform === ConnectionPlatform.CUSTOM_API) {
      if (body.customApiUrl) updateData.customApiUrl = body.customApiUrl;
      if (body.customApiKey)
        updateData.customApiKey = encrypt(body.customApiKey);
      if (body.customApiSecret)
        updateData.customApiSecret = encrypt(body.customApiSecret);
      if (body.customApiMethod)
        updateData.customApiMethod = body.customApiMethod;
      if (body.customApiAuthType)
        updateData.customApiAuthType = body.customApiAuthType;
      if (body.customApiHeaders !== undefined)
        updateData.customApiHeaders = body.customApiHeaders;
      if (body.customApiPayloadMapping !== undefined)
        updateData.customApiPayloadMapping = body.customApiPayloadMapping;
      if (body.customApiResponseMapping !== undefined)
        updateData.customApiResponseMapping = body.customApiResponseMapping;
    }

    const integration = await prisma.publishingIntegration.update({
      where: { id: integrationId },
      data: updateData,
    });

    return sendSuccess(res, { integration });
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    console.error("Error updating integration:", error);
    return sendError(res, "Failed to update integration", 500);
  }
}

/**
 * Get all integrations for a user
 */
export async function getIntegrations(req: Request, res: Response) {
  try {
    const { userId } = req.params;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Now query integrations using the database User.id
    const integrations = await prisma.publishingIntegration.findMany({
      where: { userId: databaseUserId, isActive: true },
      include: {
        wordpressOAuthToken: {
          select: {
            id: true,
            wordpressSiteUrl: true,
            isActive: true,
            connectedAt: true,
            lastUsedAt: true,
            tokenExpiresAt: true,
          },
        },
        shopifyOAuthToken: {
          select: {
            id: true,
            shopDomain: true,
            isActive: true,
            connectedAt: true,
            lastUsedAt: true,
            tokenExpiresAt: true,
            shopName: true,
          },
        },
        webflowOAuthToken: {
          select: {
            id: true,
            siteId: true,
            isActive: true,
            connectedAt: true,
            lastUsedAt: true,
            tokenExpiresAt: true,
            siteName: true,
            siteUrl: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Remove sensitive data from response
    const sanitized = integrations.map((integration) => ({
      ...integration,
      wordpressPassword: integration.wordpressPassword ? "***" : null,
      shopifyAccessToken: integration.shopifyAccessToken ? "***" : null,
      webflowApiKey: integration.webflowApiKey ? "***" : null,
      framerApiKey: integration.framerApiKey ? "***" : null,
      customApiKey: integration.customApiKey ? "***" : null,
      customApiSecret: integration.customApiSecret ? "***" : null,
      // Integration key is safe to return (it's used for authentication, not a secret)
      wordpressIntegrationKey: integration.wordpressIntegrationKey || null,
    }));

    return sendSuccess(res, { integrations: sanitized });
  } catch (error) {
    console.error("Error fetching integrations:", error);
    return sendError(res, "Failed to fetch integrations", 500);
  }
}

/**
 * Delete/Disconnect an integration
 */
export async function disconnectIntegration(req: Request, res: Response) {
  try {
    const { integrationId } = req.params;
    const { userId } = req.body;

    if (!integrationId) {
      return sendError(res, "Integration ID is required", 400);
    }

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    const integration = await prisma.publishingIntegration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      return sendError(res, "Integration not found", 404);
    }

    if (integration.userId !== databaseUserId) {
      return sendError(res, "Unauthorized", 403);
    }

    // Soft delete by setting isActive to false
    await prisma.publishingIntegration.update({
      where: { id: integrationId },
      data: { isActive: false },
    });

    return sendSuccess(res, { message: "Integration disconnected" });
  } catch (error) {
    console.error("Error disconnecting integration:", error);
    return sendError(res, "Failed to disconnect integration", 500);
  }
}

/**
 * Test connection to an integration
 */
export async function testConnection(req: Request, res: Response) {
  try {
    const body = TEST_CONNECTION.parse(req.body);

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(body.userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    const integration = await prisma.publishingIntegration.findUnique({
      where: { id: body.integrationId },
    });

    if (!integration) {
      return sendError(res, "Integration not found", 404);
    }

    if (integration.userId !== databaseUserId) {
      return sendError(res, "Unauthorized", 403);
    }

    const result = await publishingService.testConnection(integration as any);

    // Update integration with test result
    await prisma.publishingIntegration.update({
      where: { id: body.integrationId },
      data: {
        isVerified: result.success,
        lastError: result.error || null,
        lastErrorAt: result.error ? new Date() : null,
        lastSyncAt: result.success ? new Date() : null,
      },
    });

    return sendSuccess(res, result);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    console.error("Error testing connection:", error);
    return sendError(res, "Failed to test connection", 500);
  }
}

/**
 * Publish a blog to one or more platforms
 */
export async function publishBlog(req: Request, res: Response) {
  try {
    const body = PUBLISH_BLOG.parse(req.body);

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(body.userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Fetch blog
    const blog = await prisma.blog.findUnique({
      where: { id: body.blogId },
      include: {
        meta: true,
        customField: true,
      },
    });

    if (!blog) {
      return sendError(res, "Blog not found", 404);
    }

    // Prepare blog data
    const blogData: any = {
      id: blog.id,
      title: blog.title,
      content: blog.content,
      excerpt: blog.excerpt,
      slug: blog.slug,
      featured_media: blog.featured_media,
      status: blog.status,
      userId: blog.userId,
      meta: blog.meta
        ? {
            seo_title: blog.meta.seo_title,
            seo_description: blog.meta.seo_description,
            focus_keyword: blog.meta.focus_keyword,
            keywords: blog.meta.keywords,
          }
        : undefined,
      custom_fields: blog.customField
        ? {
            reading_time: blog.customField.reading_time,
            rating: blog.customField.rating,
          }
        : undefined,
      categories: blog.categories,
      tags: blog.tags,
    };

    // Find integrations to publish to
    let integrations;

    if (body.integrationId) {
      // Publish to specific integration
      const integration = await prisma.publishingIntegration.findUnique({
        where: { id: body.integrationId },
        include: {
          wordpressOAuthToken: true,
          shopifyOAuthToken: true,
          webflowOAuthToken: true,
        },
      });
      if (!integration || integration.userId !== databaseUserId) {
        return sendError(res, "Integration not found", 404);
      }
      integrations = [integration];
    } else if (body.platform) {
      // Publish to all integrations of a platform
      integrations = await prisma.publishingIntegration.findMany({
        where: {
          userId: databaseUserId,
          platform: body.platform,
          isActive: true,
        },
        include: {
          wordpressOAuthToken: true,
          shopifyOAuthToken: true,
          webflowOAuthToken: true,
        },
      });
    } else {
      // Publish to all active integrations
      integrations = await prisma.publishingIntegration.findMany({
        where: {
          userId: databaseUserId,
          isActive: true,
          autoPublish: false, // Only manual publishes, not auto-publish ones
        },
        include: {
          wordpressOAuthToken: true,
          shopifyOAuthToken: true,
          webflowOAuthToken: true,
        },
      });
    }

    if (integrations.length === 0) {
      return sendError(res, "No active integrations found", 400);
    }

    // Publish to each integration
    const results = [];

    for (const integration of integrations) {
      try {
        // Create or update PublishedBlog record
        let publishedBlog = await prisma.publishedBlog.findUnique({
          where: {
            blogId_integrationId: {
              blogId: body.blogId,
              integrationId: integration.id,
            },
          },
        });

        if (!publishedBlog) {
          publishedBlog = await prisma.publishedBlog.create({
            data: {
              blogId: body.blogId,
              integrationId: integration.id,
              platform: integration.platform,
              status: PublishStatus.PUBLISHING,
            },
          });
        } else {
          await prisma.publishedBlog.update({
            where: { id: publishedBlog.id },
            data: { status: PublishStatus.PUBLISHING },
          });
        }

        // Publish to platform
        const publishResult = await publishingService.publishBlogWithRetry(
          blogData,
          integration as any
        );

        // Update PublishedBlog record
        await prisma.publishedBlog.update({
          where: { id: publishedBlog.id },
          data: {
            status: publishResult.success
              ? PublishStatus.PUBLISHED
              : PublishStatus.FAILED,
            externalPostId: publishResult.postId,
            externalPostUrl: publishResult.postUrl,
            publishStatus: publishResult.status,
            lastError: publishResult.error,
            lastSyncedAt: new Date(),
            publishedAt: publishResult.success ? new Date() : null,
            platformResponse: publishResult.platformResponse,
            retryCount: publishResult.success
              ? 0
              : publishedBlog.retryCount + 1,
          },
        });

        // Update blog URL in Pinecone only when successfully published
        if (publishResult.success && publishResult.postUrl) {
          try {
            await updateBlogUrl(body.blogId, publishResult.postUrl);
            console.log(`✅ Updated blog ${body.blogId} URL in Pinecone: ${publishResult.postUrl}`);
          } catch (error) {
            console.error(`❌ Failed to update blog URL in Pinecone:`, error);
            // Don't fail the publish if Pinecone update fails
          }
        }

        results.push({
          integrationId: integration.id,
          platform: integration.platform,
          success: publishResult.success,
          postId: publishResult.postId,
          postUrl: publishResult.postUrl,
          error: publishResult.error,
        });
      } catch (error: any) {
        console.error(
          `Error publishing to integration ${integration.id}:`,
          error
        );
        results.push({
          integrationId: integration.id,
          platform: integration.platform,
          success: false,
          error: error.message,
        });
      }
    }

    return sendSuccess(res, { results });
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    console.error("Error publishing blog:", error);
    return sendError(res, "Failed to publish blog", 500);
  }
}

/**
 * Get published blogs
 */
export async function getPublishedBlogs(req: Request, res: Response) {
  try {
    const query = GET_PUBLISHED_BLOGS.parse(req.query);
    const { userId } = req.params;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    const where: any = {
      blog: {
        userId: databaseUserId,
      },
    };

    if (query.blogId) {
      where.blogId = query.blogId;
    }

    if (query.platform) {
      where.platform = query.platform;
    }

    if (query.status) {
      where.status = query.status as PublishStatus;
    }

    const publishedBlogs = await prisma.publishedBlog.findMany({
      where,
      include: {
        integration: {
          select: {
            id: true,
            platform: true,
            connectionName: true,
          },
        },
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return sendSuccess(res, { publishedBlogs });
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    console.error("Error fetching published blogs:", error);
    return sendError(res, "Failed to fetch published blogs", 500);
  }
}

/**
 * Helper: Validate platform-specific fields
 */
function validatePlatformFields(body: any): string | null {
  switch (body.platform) {
    case ConnectionPlatform.WORDPRESS:
      if (
        !body.wordpressUrl ||
        !body.wordpressUsername ||
        !body.wordpressPassword
      ) {
        return "WordPress URL, username, and password are required";
      }
      break;
    case ConnectionPlatform.SHOPIFY:
      if (!body.shopifyShopDomain || !body.shopifyAccessToken) {
        return "Shopify shop domain and access token are required";
      }
      break;
    case ConnectionPlatform.WEBFLOW:
      if (!body.webflowSiteId || !body.webflowApiKey) {
        return "Webflow site ID and API key are required";
      }
      break;
    case ConnectionPlatform.FRAMER:
      if (!body.framerProjectId || !body.framerApiKey) {
        return "Framer project ID and API key are required";
      }
      break;
    case ConnectionPlatform.CUSTOM_API:
      if (!body.customApiUrl) {
        return "Custom API URL is required";
      }
      break;
  }
  return null;
}
