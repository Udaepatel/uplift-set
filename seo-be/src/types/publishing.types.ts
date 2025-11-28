import { ConnectionPlatform, PublishAs, PublishStatus } from "@prisma/client";

export interface PublishResult {
  success: boolean;
  postId?: string;
  postUrl?: string;
  status?: string;
  error?: string;
  platformResponse?: any;
}

export interface BlogPublishData {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  slug: string;
  featured_media?: string;
  status: string;
  userId: string;
  meta?: {
    seo_title: string;
    seo_description: string;
    focus_keyword?: string;
    keywords?: string[];
  };
  custom_fields?: {
    reading_time?: string;
    rating?: number;
  };
  categories?: string[];
  tags?: string[];
}

export interface PublishingIntegrationData {
  id: string;
  userId: string;
  platform: ConnectionPlatform;
  isActive: boolean;
  autoPublish: boolean;
  publishAs: PublishAs;
  
  // WordPress
  wordpressUrl?: string | null;
  wordpressUsername?: string | null;
  wordpressPassword?: string | null;
  wordpressConnectionMethod?: string | null; // "REST_API" | "PLUGIN"
  wordpressOAuthTokenId?: string | null;
  
  // Webflow (backward compatibility - API Key)
  webflowSiteId?: string | null;
  webflowApiKey?: string | null;
  webflowCollectionId?: string | null;
  // Webflow OAuth (NEW)
  webflowConnectionMethod?: string | null; // "API_KEY" | "OAUTH"
  webflowOAuthTokenId?: string | null;
  
  // Shopify (backward compatibility - API Key)
  shopifyShopDomain?: string | null;
  shopifyAccessToken?: string | null;
  shopifyApiVersion?: string | null;
  shopifyBlogId?: string | null;
  // Shopify App OAuth (NEW)
  shopifyConnectionMethod?: string | null; // "API_KEY" | "OAUTH"
  shopifyOAuthTokenId?: string | null;
  
  // Framer
  framerProjectId?: string | null;
  framerApiKey?: string | null;
  framerCollectionName?: string | null;
  
  // Custom API
  customApiUrl?: string | null;
  customApiKey?: string | null;
  customApiSecret?: string | null;
  customApiMethod?: string | null;
  customApiAuthType?: string | null;
  customApiHeaders?: any;
  customApiPayloadMapping?: any;
  customApiResponseMapping?: any;
  
  // Wix OAuth (Wix requires OAuth 2.0)
  wixSiteId?: string | null;
  wixConnectionMethod?: string | null; // "OAUTH" only
  wixOAuthTokenId?: string | null;
  wixCollectionId?: string | null;
  
  // Reddit OAuth
  redditOAuthTokenId?: string | null;
  redditSubreddit?: string | null;
  
  // Medium OAuth
  mediumOAuthTokenId?: string | null;
  mediumPublicationId?: string | null;
}

export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

