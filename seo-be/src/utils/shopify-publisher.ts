import axios from "axios";
import type { PublishResult, BlogPublishData } from "../types/publishing.types";

interface ShopifyCredentials {
  shopDomain: string;
  // API Key credentials (legacy)
  accessToken?: string;
  // OAuth credentials (new)
  oauthAccessToken?: string;
  connectionMethod?: "API_KEY" | "OAUTH";
  apiVersion: string;
  blogId?: string | null;
}

export async function publishToShopify(
  blog: BlogPublishData,
  credentials: ShopifyCredentials
): Promise<PublishResult> {
  try {
    // Normalize shop domain (remove https:// and trailing slash)
    const shopDomain = credentials.shopDomain
      .replace(/^https?:\/\//, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${shopDomain}/admin/api/${credentials.apiVersion}`;

    // Use OAuth token if available, otherwise fall back to API key
    const accessToken = credentials.connectionMethod === "OAUTH" && credentials.oauthAccessToken
      ? credentials.oauthAccessToken
      : credentials.accessToken;

    if (!accessToken) {
      throw new Error("Shopify access token is required");
    }

    const headers = {
      "X-Shopify-Access-Token": accessToken,
      "Content-Type": "application/json",
    };

    // First, get or create blog
    let blogId = credentials.blogId;

    if (!blogId) {
      // List blogs to find default blog
      const blogsResponse = await axios.get(`${baseUrl}/blogs.json`, {
        headers,
      });

      if (blogsResponse.data.blogs && blogsResponse.data.blogs.length > 0) {
        blogId = blogsResponse.data.blogs[0].id.toString();
        console.log(`[Shopify] Using blog ID: ${blogId}`);
      } else {
        throw new Error("No blog found. Please create a blog in Shopify first.");
      }
    }

    // Upload featured image if provided
    let imageUrl: string | null = null;

    if (blog.featured_media) {
      try {
        // Shopify doesn't have a direct media API, so we'll use the image URL as-is
        // In production, you might want to upload to Shopify's Files API
        imageUrl = blog.featured_media;
        console.log(`[Shopify] Using featured image: ${imageUrl}`);
      } catch (error: any) {
        console.warn("[Shopify] ⚠️ Could not process featured image:", error);
      }
    }

    // Create article
    const articleData = {
      article: {
        title: blog.title,
        body_html: blog.content,
        summary: blog.excerpt,
        handle: blog.slug,
        published: blog.status === "publish",
        ...(imageUrl && { image: { src: imageUrl } }),
        ...(blog.tags && blog.tags.length > 0 && { tags: blog.tags.join(",") }),
      },
    };

    console.log(`[Shopify] Creating article in blog ${blogId}...`);

    const response = await axios.post(
      `${baseUrl}/blogs/${blogId}/articles.json`,
      articleData,
      { headers }
    );

    const article = response.data.article;

    console.log(`[Shopify] ✅ Article created!`);
    console.log(`[Shopify] Article ID: ${article.id}`);
    console.log(`[Shopify] Article URL: ${article.url}`);

    return {
      success: true,
      postId: String(article.id),
      postUrl: article.url,
      status: article.published ? "published" : "draft",
      platformResponse: article,
    };
  } catch (error: any) {
    console.error("[Shopify] ❌ Error creating article:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data?.errors || error.message);

    throw new Error(
      error.response?.data?.errors
        ? JSON.stringify(error.response.data.errors)
        : `Failed to create Shopify article: ${error.message}`
    );
  }
}

export async function testShopifyConnection(
  credentials: ShopifyCredentials
): Promise<{ success: boolean; error?: string }> {
  try {
    const shopDomain = credentials.shopDomain
      .replace(/^https?:\/\//, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${shopDomain}/admin/api/${credentials.apiVersion}`;

    // Use OAuth token if available, otherwise fall back to API key
    const accessToken = credentials.connectionMethod === "OAUTH" && credentials.oauthAccessToken
      ? credentials.oauthAccessToken
      : credentials.accessToken;

    if (!accessToken) {
      return {
        success: false,
        error: "Shopify access token is required",
      };
    }

    const response = await axios.get(`${baseUrl}/shop.json`, {
      headers: {
        "X-Shopify-Access-Token": accessToken,
      },
    });

    if (response.status === 200 && response.data.shop) {
      return { success: true };
    }

    return {
      success: false,
      error: "Invalid response from Shopify",
    };
  } catch (error: any) {
    return {
      success: false,
      error:
        error.response?.data?.errors
          ? JSON.stringify(error.response.data.errors)
          : error.message || "Failed to connect to Shopify",
    };
  }
}

