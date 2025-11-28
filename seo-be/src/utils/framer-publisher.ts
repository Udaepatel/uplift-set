import axios from "axios";
import type { PublishResult, BlogPublishData } from "../types/publishing.types";

interface FramerCredentials {
  projectId: string;
  apiKey: string;
  collectionName?: string | null;
}

export async function publishToFramer(
  blog: BlogPublishData,
  credentials: FramerCredentials
): Promise<PublishResult> {
  try {
    const baseUrl = "https://api.framer.com/v1";

    const headers = {
      Authorization: `Bearer ${credentials.apiKey}`,
      "Content-Type": "application/json",
    };

    if (!credentials.collectionName) {
      throw new Error(
        "Collection name is required. Please provide a Framer CMS collection name."
      );
    }

    // Upload featured image if provided
    let imageUrl: string | null = null;

    if (blog.featured_media) {
      try {
        // Framer CMS typically uses image URLs directly
        // In production, you might want to upload to Framer's asset storage
        imageUrl = blog.featured_media;
        console.log(`[Framer] Using featured image URL: ${imageUrl}`);
      } catch (error: any) {
        console.warn("[Framer] ⚠️ Could not process featured image:", error);
      }
    }

    // Create CMS entry
    const entryData: any = {
      name: blog.title,
      slug: blog.slug,
      content: blog.content,
      excerpt: blog.excerpt,
      ...(imageUrl && { featuredImage: imageUrl }),
      ...(blog.tags && blog.tags.length > 0 && { tags: blog.tags }),
    };

    // Determine publish status
    if (blog.status === "publish") {
      entryData.published = true;
    } else {
      entryData.published = false;
    }

    console.log(
      `[Framer] Creating CMS entry in collection ${credentials.collectionName}...`
    );

    // Note: Framer API structure may vary - adjust based on actual API
    const response = await axios.post(
      `${baseUrl}/projects/${credentials.projectId}/collections/${credentials.collectionName}/entries`,
      entryData,
      { headers }
    );

    const entry = response.data;

    console.log(`[Framer] ✅ CMS entry created!`);
    console.log(`[Framer] Entry ID: ${entry.id}`);

    return {
      success: true,
      postId: entry.id,
      postUrl: entry.url || entry.slug,
      status: entry.published ? "published" : "draft",
      platformResponse: entry,
    };
  } catch (error: any) {
    console.error("[Framer] ❌ Error creating CMS entry:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data?.message || error.message);

    throw new Error(
      error.response?.data?.message ||
        `Failed to create Framer entry: ${error.message}`
    );
  }
}

export async function testFramerConnection(
  credentials: FramerCredentials
): Promise<{ success: boolean; error?: string }> {
  try {
    const baseUrl = "https://api.framer.com/v1";

    const response = await axios.get(
      `${baseUrl}/projects/${credentials.projectId}`,
      {
        headers: {
          Authorization: `Bearer ${credentials.apiKey}`,
        },
      }
    );

    if (response.status === 200 && response.data) {
      return { success: true };
    }

    return {
      success: false,
      error: "Invalid response from Framer",
    };
  } catch (error: any) {
    return {
      success: false,
      error:
        error.response?.data?.message ||
        error.message ||
        "Failed to connect to Framer",
    };
  }
}

