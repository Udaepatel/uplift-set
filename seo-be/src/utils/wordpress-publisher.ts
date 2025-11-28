import axios from "axios";
import type { BlogPublishData, PublishResult } from "../types/publishing.types";

interface WordPressCredentials {
  websiteUrl: string;
  // REST API credentials (legacy)
  username?: string;
  appPassword?: string;
  // Plugin OAuth credentials (new)
  accessToken?: string;
  connectionMethod?: "REST_API" | "PLUGIN";
}

export async function publishToWordPress(
  blog: BlogPublishData,
  credentials: WordPressCredentials
): Promise<PublishResult> {
  // Check if using plugin or REST API
  if (credentials.connectionMethod === "PLUGIN" && credentials.accessToken) {
    return await publishViaPlugin(blog, credentials);
  } else {
    return await publishViaRestApi(blog, credentials);
  }
}

/**
 * Publish via WordPress Plugin (OAuth)
 */
async function publishViaPlugin(
  blog: BlogPublishData,
  credentials: WordPressCredentials
): Promise<PublishResult> {
  try {
    console.log(`[WordPress Plugin] Publishing blog ${blog.id} via plugin...`);

    const response = await axios.post(
      `${credentials.websiteUrl}/wp-json/seo-tool/v1/publish`,
      {
        title: blog.title,
        content: blog.content,
        excerpt: blog.excerpt || "",
        slug: blog.slug,
        status: blog.status.toLowerCase(),
        featured_media_url: blog.featured_media,
        meta_fields: {
          seo_tool_blog_id: blog.id,
          seo_tool_keyword: blog.meta?.focus_keyword || "",
        },
      },
      {
        headers: {
          Authorization: `Bearer ${credentials.accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log(`[WordPress Plugin] ✅ Blog post created!`);
    console.log(`[WordPress Plugin] Post ID: ${response.data.post_id}`);
    console.log(`[WordPress Plugin] Post URL: ${response.data.post_url}`);

    return {
      success: true,
      postId: String(response.data.post_id),
      postUrl: response.data.post_url,
      status: response.data.status,
      platformResponse: response.data,
    };
  } catch (error: any) {
    console.error("[WordPress Plugin] ❌ Error creating blog post:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data?.message || error.message);

    throw new Error(
      error.response?.data?.message ||
        `Failed to create WordPress post via plugin: ${error.message}`
    );
  }
}

/**
 * Publish via WordPress REST API (legacy)
 */
async function publishViaRestApi(
  blog: BlogPublishData,
  credentials: WordPressCredentials
): Promise<PublishResult> {
  try {
    if (!credentials.username || !credentials.appPassword) {
      throw new Error(
        "WordPress username and password are required for REST API mode"
      );
    }

    const cleanPassword = credentials.appPassword!.replace(/\s/g, "");
    const authString = Buffer.from(
      `${credentials.username}:${cleanPassword}`
    ).toString("base64");

    const authHeader = {
      Authorization: `Basic ${authString}`,
      "Content-Type": "application/json",
    };

    // Upload featured image if provided
    let featuredMediaId: number | null = null;

    if (blog.featured_media) {
      try {
        const imageResponse = await axios.get(blog.featured_media, {
          responseType: "arraybuffer",
        });

        const imageData = imageResponse.data;
        const contentType =
          imageResponse.headers["content-type"] || "image/jpeg";
        const extension = contentType.split("/")[1] || "jpg";
        const filename = `${blog.slug}-featured-image.${extension}`;

        console.log(`[WordPress] Uploading featured image...`);

        const mediaResponse = await axios.post(
          `${credentials.websiteUrl}/wp-json/wp/v2/media`,
          imageData,
          {
            headers: {
              Authorization: `Basic ${authString}`,
              "Content-Type": contentType,
              "Content-Disposition": `attachment; filename="${filename}"`,
            },
            decompress: false,
            validateStatus: null,
          }
        );

        if (mediaResponse.status === 201 || mediaResponse.status === 200) {
          featuredMediaId = mediaResponse.data.id;
          console.log(
            `[WordPress] ✅ Featured image uploaded. Media ID: ${featuredMediaId}`
          );
        } else {
          console.warn(
            `[WordPress] ⚠️ Failed to upload featured image: ${mediaResponse.status}`
          );
        }
      } catch (error: any) {
        console.error("[WordPress] ❌ Error uploading featured image:", error);
        // Continue without featured image
      }
    }

    // Create blog post
    const postData: any = {
      title: blog.title,
      content: blog.content,
      status: blog.status.toLowerCase(),
      excerpt: blog.excerpt,
      slug: blog.slug,
    };

    if (featuredMediaId) {
      postData.featured_media = featuredMediaId;
    }

    console.log("[WordPress] Creating blog post...");

    const response = await axios.post(
      `${credentials.websiteUrl}/wp-json/wp/v2/posts`,
      postData,
      {
        headers: authHeader,
      }
    );

    console.log(`[WordPress] ✅ Blog post created!`);
    console.log(`[WordPress] Post ID: ${response.data.id}`);
    console.log(`[WordPress] Post URL: ${response.data.link}`);

    return {
      success: true,
      postId: String(response.data.id),
      postUrl: response.data.link,
      status: response.data.status,
      platformResponse: response.data,
    };
  } catch (error: any) {
    console.error("[WordPress] ❌ Error creating blog post:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data?.message || error.message);

    throw new Error(
      error.response?.data?.message ||
        `Failed to create WordPress post: ${error.message}`
    );
  }
}

export async function testWordPressConnection(
  credentials: WordPressCredentials
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!credentials.username || !credentials.appPassword) {
      return {
        success: false,
        error: "WordPress username and password are required",
      };
    }

    const cleanPassword = credentials.appPassword.replace(/\s/g, "");
    const authString = Buffer.from(
      `${credentials.username}:${cleanPassword}`
    ).toString("base64");

    const response = await axios.get(
      `${credentials.websiteUrl}/wp-json/wp/v2/users/me`,
      {
        headers: {
          Authorization: `Basic ${authString}`,
        },
      }
    );

    if (response.status === 200) {
      return { success: true };
    }

    return {
      success: false,
      error: "Invalid response from WordPress",
    };
  } catch (error: any) {
    return {
      success: false,
      error:
        error.response?.data?.message ||
        error.message ||
        "Failed to connect to WordPress",
    };
  }
}
