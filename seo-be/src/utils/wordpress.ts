import axios from "axios";
import { z } from "zod";
import { prisma } from "../config/db.config";
import { CREATE_BLOG } from "../validators/blog.validation";
import { decrypt, isEncrypted } from "./encryption";

type WordPressUploadPayload = z.infer<typeof CREATE_BLOG>;

export async function uploadBlogToWordPress(payload: WordPressUploadPayload) {
  const wordpress = await prisma.wordPressintegration.findUnique({
    where: {
      userId: payload.userId,
    },
  });

  if (!wordpress) {
    throw new Error("WordPress error");
  }

  // Decrypt the password if it's encrypted, otherwise use as-is (for backward compatibility)
  const rawPassword = isEncrypted(wordpress.app_password)
    ? decrypt(wordpress.app_password)
    : wordpress.app_password;

  const cleanPassword = rawPassword.replace(/\s/g, "");
  const credentials = Buffer.from(
    `${wordpress.username}:${cleanPassword}`
  ).toString("base64");

  const authHeader = {
    Authorization: `Basic ${credentials}`,
    "Content-Type": "application/json",
  };

  let featuredMediaId: number | null = null;

  if (payload.featured_media) {
    try {
      const imageResponse = await axios.get(payload.featured_media, {
        responseType: "arraybuffer",
      });

      const imageData = imageResponse.data;
      const contentType = imageResponse.headers["content-type"] || "image/jpeg";

      const extension = contentType.split("/")[1] || "jpg";
      const filename = `${payload.slug}-featured-image.${extension}`;

      console.log(`Uploading featured image to WordPress...`);

      const mediaResponse = await axios.post(
        `${wordpress.websiteUrl}/wp-json/wp/v2/media`,
        imageData,
        {
          headers: {
            Authorization: `Basic ${credentials}`,
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename="${filename}"`,
          },
          decompress: false,
          validateStatus: null,
        }
      );

      featuredMediaId = mediaResponse.data.id;
      console.log(
        `✅ Successfully uploaded featured image. Media ID: ${featuredMediaId}`
      );
    } catch (error: any) {
      console.error("❌ Error uploading featured image:");
      console.error("Status:", error.response?.status);
      console.error("Message:", error.response?.data?.message || error.message);
      console.error("Details:", error.response?.data);
    }
  }

  try {
    const postData = {
      title: payload.title,
      content: payload.content,
      status: payload.status.toLowerCase(),
      excerpt: payload.excerpt,
      slug: payload.slug,
      ...(featuredMediaId && { featured_media: featuredMediaId }),
    };

    console.log("Creating WordPress post...");

    const response = await axios.post(
      `${wordpress.websiteUrl}/wp-json/wp/v2/posts`,
      postData,
      {
        headers: authHeader,
      }
    );

    console.log(`✅ Successfully created blog post!`);
    console.log(`Post ID: ${response.data.id}`);
    console.log(`Post URL: ${response.data.link}`);
    console.log(`Status: ${response.data.status}`);

    return {
      success: true,
      postId: response.data.id,
      postUrl: response.data.link,
      status: response.data.status,
      featuredMediaId: featuredMediaId,
      data: response.data,
    };
  } catch (error: any) {
    console.error("❌ Error creating blog post:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data?.message || error.message);
    console.error("Details:", error.response?.data);

    throw new Error(
      error.response?.data?.message ||
        `Failed to create WordPress post: ${error.message}`
    );
  }
}

export async function updateWordPressPost(
  postId: number,
  payload: Partial<WordPressUploadPayload>
) {
  const wordpress = await prisma.wordPressintegration.findUnique({
    where: {
      userId: payload.userId,
    },
  });

  if (!wordpress) {
    throw new Error("WordPress environment variables are not set.");
  }

  // Decrypt the password if it's encrypted, otherwise use as-is (for backward compatibility)
  const rawPassword = isEncrypted(wordpress.app_password)
    ? decrypt(wordpress.app_password)
    : wordpress.app_password;

  const cleanPassword = rawPassword.replace(/\s/g, "");
  const credentials = Buffer.from(
    `${wordpress.username}:${cleanPassword}`
  ).toString("base64");

  const authHeader = {
    Authorization: `Basic ${credentials}`,
    "Content-Type": "application/json",
  };

  try {
    const updateData: any = {};

    if (payload.title) updateData.title = payload.title;
    if (payload.content) updateData.content = payload.content;
    if (payload.status) updateData.status = payload.status.toLowerCase();
    if (payload.excerpt) updateData.excerpt = payload.excerpt;
    if (payload.slug) updateData.slug = payload.slug;

    const response = await axios.post(
      `${wordpress.websiteUrl}/wp-json/wp/v2/posts/${postId}`,
      updateData,
      {
        headers: authHeader,
      }
    );

    console.log(`✅ Successfully updated post ${postId}`);
    return response.data;
  } catch (error: any) {
    console.error("❌ Error updating post:");
    console.error(error.response?.data || error.message);
    throw error;
  }
}

export async function deleteWordPressPost(userId: string, postId: number) {
  const wordpress = await prisma.wordPressintegration.findUnique({
    where: {
      userId: userId,
    },
  });

  if (!wordpress) {
    throw new Error("WordPress environment variables are not set.");
  }

  // Decrypt the password if it's encrypted, otherwise use as-is (for backward compatibility)
  const rawPassword = isEncrypted(wordpress.app_password)
    ? decrypt(wordpress.app_password)
    : wordpress.app_password;

  const cleanPassword = rawPassword.replace(/\s/g, "");
  const credentials = Buffer.from(
    `${wordpress.username}:${cleanPassword}`
  ).toString("base64");

  const authHeader = {
    Authorization: `Basic ${credentials}`,
  };

  try {
    const response = await axios.delete(
      `${wordpress.websiteUrl}/wp-json/wp/v2/posts/${postId}`,
      {
        headers: authHeader,
      }
    );

    console.log(`✅ Successfully deleted post ${postId}`);
    return response.data;
  } catch (error: any) {
    console.error("❌ Error deleting post:");
    console.error(error.response?.data || error.message);
    throw error;
  }
}
