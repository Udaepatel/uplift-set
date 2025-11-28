"use server";

import { prisma } from "@/config/db.config";
import { encrypt } from "@/utils/encryption";
import { ConnectionPlatform, PublishAs } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface PublishingIntegration {
  id: string;
  userId: string;
  platform:
    | "WORDPRESS"
    | "WEBFLOW"
    | "SHOPIFY"
    | "FRAMER"
    | "CUSTOM_API"
    | "WIX";
  isActive: boolean;
  autoPublish: boolean;
  publishAs: "DRAFT" | "PUBLISH";
  connectionName?: string | null;
  isVerified: boolean;
  lastError?: string | null;
  lastSyncAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;

  // WordPress (backward compatibility - REST API)
  wordpressUrl?: string | null;
  wordpressUsername?: string | null;
  // WordPress Plugin OAuth (NEW)
  wordpressConnectionMethod?: "REST_API" | "PLUGIN" | null;
  wordpressOAuthTokenId?: string | null;
  wordpressOAuthToken?: {
    wordpressSiteUrl?: string;
    isActive?: boolean;
  } | null;
  // WordPress Integration Key (NEW)
  wordpressIntegrationKey?: string | null;
  wordpressIntegrationKeyCreatedAt?: Date | null;
  wordpressIntegrationKeyLastUsedAt?: Date | null;

  // Shopify (backward compatibility - API Key)
  shopifyShopDomain?: string | null;
  shopifyApiVersion?: string | null;
  shopifyBlogId?: string | null;
  // Shopify App OAuth (NEW)
  shopifyConnectionMethod?: "API_KEY" | "OAUTH" | null;
  shopifyOAuthTokenId?: string | null;
  shopifyOAuthToken?: {
    shopDomain?: string;
    shopName?: string;
    isActive?: boolean;
  } | null;

  // Webflow (backward compatibility - API Key)
  webflowSiteId?: string | null;
  webflowCollectionId?: string | null;
  // Webflow OAuth (NEW)
  webflowConnectionMethod?: "API_KEY" | "OAUTH" | null;
  webflowOAuthTokenId?: string | null;
  webflowOAuthToken?: {
    siteId?: string;
    siteName?: string;
    isActive?: boolean;
  } | null;

  // Framer
  framerProjectId?: string | null;
  framerCollectionName?: string | null;

  // Custom API
  customApiUrl?: string | null;
  customApiMethod?: string | null;
  customApiAuthType?: string | null;
  customApiHeaders?: any;
  customApiPayloadMapping?: any;
  customApiResponseMapping?: any;

  // Wix OAuth (Wix requires OAuth 2.0)
  wixSiteId?: string | null;
  wixConnectionMethod?: "OAUTH" | null;
  wixOAuthTokenId?: string | null;
  wixOAuthToken?: {
    wixSiteId?: string;
    siteName?: string;
    siteUrl?: string;
    isActive?: boolean;
  } | null;
  wixCollectionId?: string | null;
}

export interface ConnectIntegrationPayload {
  platform:
    | "WORDPRESS"
    | "WEBFLOW"
    | "SHOPIFY"
    | "FRAMER"
    | "CUSTOM_API"
    | "WIX";
  connectionName?: string;
  autoPublish?: boolean;
  publishAs?: "DRAFT" | "PUBLISH";

  // WordPress (backward compatibility - REST API)
  wordpressUrl?: string;
  wordpressUsername?: string;
  wordpressPassword?: string;
  // WordPress Plugin OAuth (NEW)
  wordpressConnectionMethod?: "REST_API" | "PLUGIN";

  // Shopify (backward compatibility - API Key)
  shopifyShopDomain?: string;
  shopifyAccessToken?: string;
  shopifyApiVersion?: string;
  shopifyBlogId?: string;
  // Shopify App OAuth (NEW)
  shopifyConnectionMethod?: "API_KEY" | "OAUTH";

  // Webflow (backward compatibility - API Key)
  webflowSiteId?: string;
  webflowApiKey?: string;
  webflowCollectionId?: string;
  // Webflow OAuth (NEW)
  webflowConnectionMethod?: "API_KEY" | "OAUTH";

  // Framer
  framerProjectId?: string;
  framerApiKey?: string;
  framerCollectionName?: string;

  // Custom API
  customApiUrl?: string;
  customApiKey?: string;
  customApiSecret?: string;
  customApiMethod?: "POST" | "PUT" | "PATCH";
  customApiAuthType?: "bearer" | "basic" | "apikey" | "oauth";
  customApiHeaders?: Record<string, string>;
  customApiPayloadMapping?: Record<string, any>;
  customApiResponseMapping?: Record<string, string>;

  // Wix OAuth (Wix requires OAuth 2.0)
  wixSiteId?: string;
  wixCollectionId?: string;
}

/**
 * Helper: Get database User ID from Clerk ID
 */
async function getDatabaseUserId(clerkId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: {
      clerkId: clerkId,
    },
    select: {
      id: true,
    },
  });
  return user?.id || null;
}

export async function connectPublishingIntegration(
  payload: ConnectIntegrationPayload & { userId: string }
) {
  try {
    if (!payload.userId) {
      throw new Error("User not authenticated");
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(payload.userId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    // Prepare integration data
    const integrationData: any = {
      userId: databaseUserId,
      platform: payload.platform,
      isActive: true,
      autoPublish: payload.autoPublish || false,
      publishAs: payload.publishAs || PublishAs.PUBLISH,
      connectionName: payload.connectionName,
    };

    // Add platform-specific fields with encryption
    switch (payload.platform) {
      case ConnectionPlatform.WORDPRESS:
        if (payload.wordpressUrl) {
          integrationData.wordpressUrl = payload.wordpressUrl;
          integrationData.wordpressConnectionMethod =
            payload.wordpressConnectionMethod || "REST_API";

          // Only add REST API credentials if using REST API method
          if (
            payload.wordpressConnectionMethod === "REST_API" ||
            !payload.wordpressConnectionMethod
          ) {
            if (payload.wordpressUsername && payload.wordpressPassword) {
              integrationData.wordpressUsername = payload.wordpressUsername;
              integrationData.wordpressPassword = encrypt(
                payload.wordpressPassword
              );
            }
          }
        }
        break;
      case ConnectionPlatform.SHOPIFY:
        if (payload.shopifyShopDomain && payload.shopifyAccessToken) {
          integrationData.shopifyShopDomain = payload.shopifyShopDomain;
          integrationData.shopifyAccessToken = encrypt(
            payload.shopifyAccessToken
          );
          integrationData.shopifyApiVersion =
            payload.shopifyApiVersion || "2024-01";
          integrationData.shopifyBlogId = payload.shopifyBlogId;
          integrationData.shopifyConnectionMethod =
            payload.shopifyConnectionMethod || "API_KEY";
        }
        break;
      case ConnectionPlatform.WEBFLOW:
        if (payload.webflowSiteId) {
          integrationData.webflowSiteId = payload.webflowSiteId;
          integrationData.webflowConnectionMethod =
            payload.webflowConnectionMethod || "API_KEY";

          // Only add API Key credentials if using API Key method
          if (
            payload.webflowConnectionMethod === "API_KEY" ||
            !payload.webflowConnectionMethod
          ) {
            if (payload.webflowApiKey) {
              integrationData.webflowApiKey = encrypt(payload.webflowApiKey);
            }
          }
          integrationData.webflowCollectionId = payload.webflowCollectionId;
        }
        break;
      case ConnectionPlatform.FRAMER:
        if (payload.framerProjectId && payload.framerApiKey) {
          integrationData.framerProjectId = payload.framerProjectId;
          integrationData.framerApiKey = encrypt(payload.framerApiKey);
          integrationData.framerCollectionName = payload.framerCollectionName;
        }
        break;
      case ConnectionPlatform.CUSTOM_API:
        if (payload.customApiUrl) {
          integrationData.customApiUrl = payload.customApiUrl;
          if (payload.customApiKey) {
            integrationData.customApiKey = encrypt(payload.customApiKey);
          }
          if (payload.customApiSecret) {
            integrationData.customApiSecret = encrypt(payload.customApiSecret);
          }
          integrationData.customApiMethod = payload.customApiMethod || "POST";
          integrationData.customApiAuthType =
            payload.customApiAuthType || "bearer";
          integrationData.customApiHeaders = payload.customApiHeaders;
          integrationData.customApiPayloadMapping =
            payload.customApiPayloadMapping;
          integrationData.customApiResponseMapping =
            payload.customApiResponseMapping;
        }
        break;
      case ConnectionPlatform.WIX:
        if (payload.wixSiteId) {
          integrationData.wixSiteId = payload.wixSiteId;
          integrationData.wixConnectionMethod = "OAUTH";
          integrationData.wixCollectionId = payload.wixCollectionId;
        }
        break;
    }

    // Upsert integration
    const integration = await prisma.publishingIntegration.upsert({
      where: {
        userId_platform: {
          userId: databaseUserId,
          platform: payload.platform,
        },
      },
      create: integrationData,
      update: {
        ...integrationData,
        updatedAt: new Date(),
      },
    });

    const sanitized = {
      ...integration,
      wordpressPassword: integration.wordpressPassword ? "***" : null,
      shopifyAccessToken: integration.shopifyAccessToken ? "***" : null,
      webflowApiKey: integration.webflowApiKey ? "***" : null,
      framerApiKey: integration.framerApiKey ? "***" : null,
      customApiKey: integration.customApiKey ? "***" : null,
      customApiSecret: integration.customApiSecret ? "***" : null,
    };

    return {
      success: true,
      integration: sanitized,
    };
  } catch (error: any) {
    console.error("Error connecting integration:", error);
    throw new Error(error.message || "Failed to connect integration");
  }
}

export async function getPublishingIntegrations(userId: string) {
  try {
    if (!userId) {
      throw new Error("User not authenticated");
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    const integrations = await prisma.publishingIntegration.findMany({
      where: { userId: databaseUserId, isActive: true },
      include: {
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
        wordpressOAuthToken: {
          select: {
            id: true,
            wordpressSiteUrl: true,
            isActive: true,
            connectedAt: true,
            lastUsedAt: true,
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
        wixOAuthToken: {
          select: {
            id: true,
            wixSiteId: true,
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
    }));

    return {
      success: true,
      integrations: sanitized,
    };
  } catch (error: any) {
    console.error("Error fetching integrations:", error);
    throw new Error(error.message || "Failed to fetch integrations");
  }
}

export async function updatePublishingIntegration(
  integrationId: string,
  userId: string,
  updates: {
    autoPublish?: boolean;
    publishAs?: "DRAFT" | "PUBLISH";
    connectionName?: string;
  }
) {
  try {
    if (!userId) {
      throw new Error("User not authenticated");
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    const integration = await prisma.publishingIntegration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new Error("Integration not found");
    }

    if (integration.userId !== databaseUserId) {
      throw new Error("Unauthorized");
    }

    // Update integration
    const updated = await prisma.publishingIntegration.update({
      where: { id: integrationId },
      data: {
        ...(updates.autoPublish !== undefined && {
          autoPublish: updates.autoPublish,
        }),
        ...(updates.publishAs && { publishAs: updates.publishAs as PublishAs }),
        ...(updates.connectionName !== undefined && {
          connectionName: updates.connectionName,
        }),
        updatedAt: new Date(),
      },
    });

    // Revalidate the publish console page to refresh the UI
    revalidatePath("/dashboard/publish-console");

    return {
      success: true,
      integration: updated,
    };
  } catch (error: any) {
    console.error("Error updating integration:", error);
    throw new Error(error.message || "Failed to update integration");
  }
}

export async function disconnectPublishingIntegration(
  integrationId: string,
  userId: string
) {
  try {
    if (!userId) {
      throw new Error("User not authenticated");
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    const integration = await prisma.publishingIntegration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new Error("Integration not found");
    }

    if (integration.userId !== databaseUserId) {
      throw new Error("Unauthorized");
    }

    // Soft delete by setting isActive to false
    await prisma.publishingIntegration.update({
      where: { id: integrationId },
      data: { isActive: false },
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error disconnecting integration:", error);
    throw new Error(error.message || "Failed to disconnect integration");
  }
}

export async function testPublishingConnection(
  integrationId: string,
  userId: string
) {
  try {
    if (!userId) {
      throw new Error("User not authenticated");
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    const integration = await prisma.publishingIntegration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new Error("Integration not found");
    }

    if (integration.userId !== databaseUserId) {
      throw new Error("Unauthorized");
    }

    // For now, we'll use the backend API for connection testing since it requires
    // platform-specific API calls and decryption logic
    // This keeps the server action simple while leveraging existing backend logic
    const API_BASE_URL =
      process.env.NEXT_PUBLIC_API_BASE_URL || "https://seotoolstaging.site";
    const response = await fetch(
      `${API_BASE_URL}/api/v1/publishing/test-connection`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: databaseUserId,
          integrationId: integrationId,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Connection test failed");
    }

    const data = await response.json();

    return {
      success: true,
      result: data.data,
    };
  } catch (error: any) {
    console.error("Error testing connection:", error);
    throw new Error(error.message || "Failed to test connection");
  }
}

export async function publishBlogToPlatforms(
  blogId: string,
  userId: string,
  integrationId?: string,
  platform?:
    | "WORDPRESS"
    | "WEBFLOW"
    | "SHOPIFY"
    | "FRAMER"
    | "CUSTOM_API"
    | "WIX"
) {
  try {
    if (!userId) {
      throw new Error("User not authenticated");
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    // Fetch blog
    const blog = await prisma.blog.findUnique({
      where: { id: blogId },
      include: {
        meta: true,
        customField: true,
      },
    });

    if (!blog) {
      throw new Error("Blog not found");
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

    if (integrationId) {
      // Publish to specific integration
      const integration = await prisma.publishingIntegration.findUnique({
        where: { id: integrationId },
      });
      if (!integration || integration.userId !== databaseUserId) {
        throw new Error("Integration not found");
      }
      integrations = [integration];
    } else if (platform) {
      // Publish to all integrations of a platform
      integrations = await prisma.publishingIntegration.findMany({
        where: {
          userId: databaseUserId,
          platform: platform,
          isActive: true,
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
      });
    }

    if (integrations.length === 0) {
      throw new Error("No active integrations found");
    }

    // For publishing, we'll use the backend API since it requires complex
    // platform-specific API calls, retry logic, and decryption
    const API_BASE_URL =
      process.env.NEXT_PUBLIC_API_BASE_URL || "https://seotoolstaging.site";
    const response = await fetch(`${API_BASE_URL}/api/v1/publishing/publish`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: databaseUserId,
        blogId: blogId,
        integrationId: integrationId,
        platform: platform,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to publish blog");
    }

    const data = await response.json();
    const results = data.data.results || [];

    return {
      success: true,
      results: results,
    };
  } catch (error: any) {
    console.error("Error publishing blog:", error);
    throw new Error(error.message || "Failed to publish blog");
  }
}

export async function getPublishedBlogs(userId: string, blogId?: string) {
  try {
    if (!userId) {
      throw new Error("User not authenticated");
    }

    // Get database User ID from Clerk ID
    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    const where: any = {
      blog: {
        userId: databaseUserId,
      },
    };

    if (blogId) {
      where.blogId = blogId;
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

    return {
      success: true,
      publishedBlogs: publishedBlogs,
    };
  } catch (error: any) {
    console.error("Error fetching published blogs:", error);
    throw new Error(error.message || "Failed to fetch published blogs");
  }
}
