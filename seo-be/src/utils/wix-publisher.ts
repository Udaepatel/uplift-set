import axios from "axios";
import type { PublishResult, BlogPublishData } from "../types/publishing.types";

interface WixCredentials {
  siteId: string;
  oauthAccessToken: string;
  collectionId?: string | null; // Optional: Wix collection ID for blog posts
}

/**
 * Publish a blog post to Wix
 * Wix uses OAuth 2.0 and has a Blog API for publishing posts
 */
export async function publishToWix(
  blog: BlogPublishData,
  credentials: WixCredentials
): Promise<PublishResult> {
  try {
    const baseUrl = "https://www.wixapis.com";

    if (!credentials.oauthAccessToken) {
      throw new Error("Wix OAuth access token is required");
    }

    const headers = {
      Authorization: `Bearer ${credentials.oauthAccessToken}`,
      "Content-Type": "application/json",
      "wix-site-id": credentials.siteId,
    };

    // Prepare blog post data for Wix Blog API
    const postData: any = {
      title: blog.title,
      excerpt: blog.excerpt || "",
      content: blog.content,
      slug: blog.slug,
      // Wix blog post structure
      coverMedia: blog.featured_media
        ? {
            mediaId: blog.featured_media,
            url: blog.featured_media,
          }
        : undefined,
      tags: blog.tags || [],
      categories: blog.categories || [],
      // SEO metadata
      seoData: blog.meta
        ? {
            title: blog.meta.seo_title || blog.title,
            description: blog.meta.seo_description || blog.excerpt,
            keywords: blog.meta.keywords || [],
          }
        : undefined,
      // Set publish status
      published: blog.status === "publish",
      draft: blog.status === "draft",
    };

    console.log(`[Wix] Creating blog post for site ${credentials.siteId}...`);

    // Use Wix Blog API to create post
    const response = await axios.post(
      `${baseUrl}/blog/v3/posts`,
      postData,
      { headers }
    );

    const post = response.data.post || response.data;

    console.log(`[Wix] ✅ Blog post created!`);
    console.log(`[Wix] Post ID: ${post.id || post._id}`);

    // Construct post URL
    const postUrl = post.url || 
      (post.slug ? `https://${credentials.siteId}.wixsite.com/blog/${post.slug}` : undefined);

    return {
      success: true,
      postId: post.id || post._id,
      postUrl: postUrl,
      status: post.published ? "published" : "draft",
      platformResponse: post,
    };
  } catch (error: any) {
    console.error("[Wix] ❌ Error creating blog post:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data?.message || error.message);
    console.error("Response:", error.response?.data);

    // Handle specific Wix API errors
    if (error.response?.status === 401) {
      throw new Error("Wix authentication failed. Please reconnect your Wix account.");
    }

    if (error.response?.status === 403) {
      throw new Error("Wix access denied. Please check your app permissions.");
    }

    throw new Error(
      error.response?.data?.message ||
        error.response?.data?.error?.message ||
        `Failed to create Wix blog post: ${error.message}`
    );
  }
}

/**
 * Test Wix connection
 */
export async function testWixConnection(
  credentials: WixCredentials
): Promise<{ success: boolean; error?: string }> {
  try {
    const baseUrl = "https://www.wixapis.com";

    if (!credentials.oauthAccessToken) {
      return {
        success: false,
        error: "Wix OAuth access token is required",
      };
    }

    // Test connection by fetching site info
    const response = await axios.get(
      `${baseUrl}/sites/v2/site/${credentials.siteId}`,
      {
        headers: {
          Authorization: `Bearer ${credentials.oauthAccessToken}`,
          "wix-site-id": credentials.siteId,
        },
      }
    );

    if (response.status === 200 && response.data) {
      return { success: true };
    }

    return {
      success: false,
      error: "Invalid response from Wix",
    };
  } catch (error: any) {
    if (error.response?.status === 401) {
      return {
        success: false,
        error: "Wix authentication failed. Please reconnect your Wix account.",
      };
    }

    return {
      success: false,
      error:
        error.response?.data?.message ||
        error.response?.data?.error?.message ||
        error.message ||
        "Failed to connect to Wix",
    };
  }
}

