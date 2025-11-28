import { ConnectionPlatform, PublishAs } from "@prisma/client";
import { z } from "zod";

export const CONNECT_PUBLISHING_INTEGRATION = z.object({
  userId: z.string(),
  platform: z.nativeEnum(ConnectionPlatform),
  connectionName: z.string().optional(),
  autoPublish: z.boolean().optional().default(false),
  publishAs: z.nativeEnum(PublishAs).optional().default(PublishAs.PUBLISH),

  // WordPress
  wordpressUrl: z.string().url().optional(),
  wordpressUsername: z.string().optional(),
  wordpressPassword: z.string().optional(),

  // Webflow
  webflowSiteId: z.string().optional(),
  webflowApiKey: z.string().optional(),
  webflowCollectionId: z.string().optional(),

  // Shopify
  shopifyShopDomain: z.string().optional(),
  shopifyAccessToken: z.string().optional(),
  shopifyApiVersion: z.string().optional().default("2024-01"),
  shopifyBlogId: z.string().optional(),

  // Framer
  framerProjectId: z.string().optional(),
  framerApiKey: z.string().optional(),
  framerCollectionName: z.string().optional(),

  // Custom API
  customApiUrl: z.string().url().optional(),
  customApiKey: z.string().optional(),
  customApiSecret: z.string().optional(),
  customApiMethod: z.enum(["POST", "PUT", "PATCH"]).optional().default("POST"),
  customApiAuthType: z
    .enum(["bearer", "basic", "apikey", "oauth"])
    .optional()
    .default("bearer"),

  customApiHeaders: z.record(z.string(), z.string()).optional(),
  customApiPayloadMapping: z.record(z.string(), z.any()).optional(),
  customApiResponseMapping: z.record(z.string(), z.string()).optional(),

  // Wix OAuth (Wix requires OAuth 2.0)
  wixSiteId: z.string().optional(),
  wixCollectionId: z.string().optional(),

  // Reddit OAuth
  redditSubreddit: z.string().optional(),

  // Medium OAuth
  mediumPublicationId: z.string().optional(),
});

export const UPDATE_PUBLISHING_INTEGRATION =
  CONNECT_PUBLISHING_INTEGRATION.partial();

export const PUBLISH_BLOG = z.object({
  userId: z.string(),
  blogId: z.string(),
  integrationId: z.string().optional(), // If provided, publish to specific integration
  platform: z.nativeEnum(ConnectionPlatform).optional(), // If provided, publish to all integrations of this platform
});

export const TEST_CONNECTION = z.object({
  userId: z.string(),
  integrationId: z.string(),
});

export const GET_PUBLISHED_BLOGS = z.object({
  userId: z.string(),
  blogId: z.string().optional(),
  platform: z.nativeEnum(ConnectionPlatform).optional(),
  status: z.string().optional(),
});
