import axios from "axios";
import type { PublishResult, BlogPublishData } from "../types/publishing.types";

interface WebflowCredentials {
  siteId: string;
  // API Key credentials (legacy)
  apiKey?: string;
  // OAuth credentials (new)
  oauthAccessToken?: string;
  connectionMethod?: "API_KEY" | "OAUTH";
  collectionId?: string | null;
}

export async function publishToWebflow(
  blog: BlogPublishData,
  credentials: WebflowCredentials
): Promise<PublishResult> {
  try {
    const baseUrl = "https://api.webflow.com/v2";

    // Use OAuth token if available, otherwise use API key
    const accessToken = credentials.connectionMethod === "OAUTH" && credentials.oauthAccessToken
      ? credentials.oauthAccessToken
      : credentials.apiKey;

    if (!accessToken) {
      throw new Error("Webflow access token or API key is required");
    }

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    };

    if (!credentials.collectionId) {
      throw new Error(
        "Collection ID is required. Please provide a Webflow CMS collection ID."
      );
    }

    // Upload featured image if provided
    let imageId: string | null = null;

    if (blog.featured_media) {
      try {
        // Note: Webflow asset upload requires a different endpoint
        // For now, we'll use the image URL directly if possible
        // In production, implement proper asset upload using Webflow Assets API
        console.log(`[Webflow] Using featured image URL: ${blog.featured_media}`);
        imageId = blog.featured_media;
      } catch (error: any) {
        console.warn("[Webflow] ⚠️ Could not process featured image:", error);
      }
    }

    // Create CMS item
    const itemData: any = {
      fieldData: {
        name: blog.title,
        slug: blog.slug,
        "post-body": blog.content,
        excerpt: blog.excerpt,
        ...(imageId && { "featured-image": imageId }),
        ...(blog.tags && blog.tags.length > 0 && { tags: blog.tags.join(",") }),
      },
    };

    // Determine publish status
    if (blog.status === "publish") {
      itemData.isArchived = false;
      itemData.isDraft = false;
    } else {
      itemData.isDraft = true;
    }

    console.log(`[Webflow] Creating CMS item in collection ${credentials.collectionId}...`);

    const response = await axios.post(
      `${baseUrl}/collections/${credentials.collectionId}/items`,
      itemData,
      { headers }
    );

    const item = response.data;

    console.log(`[Webflow] ✅ CMS item created!`);
    console.log(`[Webflow] Item ID: ${item.id}`);

    // Publish if needed
    if (blog.status === "publish" && !item.isDraft) {
      try {
        await axios.post(
          `${baseUrl}/collections/${credentials.collectionId}/items/${item.id}/publish`,
          {},
          { headers }
        );
        console.log(`[Webflow] ✅ Item published!`);
      } catch (publishError: any) {
        console.warn("[Webflow] ⚠️ Could not publish item:", publishError);
      }
    }

    return {
      success: true,
      postId: item.id,
      postUrl: item.fieldData?.slug
        ? `https://${credentials.siteId}.webflow.io/${item.fieldData.slug}`
        : undefined,
      status: item.isDraft ? "draft" : "published",
      platformResponse: item,
    };
  } catch (error: any) {
    console.error("[Webflow] ❌ Error creating CMS item:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data?.message || error.message);

    throw new Error(
      error.response?.data?.message ||
        `Failed to create Webflow item: ${error.message}`
    );
  }
}

export async function testWebflowConnection(
  credentials: WebflowCredentials
): Promise<{ success: boolean; error?: string }> {
  try {
    const baseUrl = "https://api.webflow.com/v2";

    // Use OAuth token if available, otherwise use API key
    const accessToken = credentials.connectionMethod === "OAUTH" && credentials.oauthAccessToken
      ? credentials.oauthAccessToken
      : credentials.apiKey;

    if (!accessToken) {
      return {
        success: false,
        error: "Webflow access token or API key is required",
      };
    }

    const response = await axios.get(`${baseUrl}/sites/${credentials.siteId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (response.status === 200 && response.data) {
      return { success: true };
    }

    return {
      success: false,
      error: "Invalid response from Webflow",
    };
  } catch (error: any) {
    return {
      success: false,
      error:
        error.response?.data?.message ||
        error.message ||
        "Failed to connect to Webflow",
    };
  }
}

