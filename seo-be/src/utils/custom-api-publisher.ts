import axios, { type AxiosRequestConfig } from "axios";
import type { BlogPublishData, PublishResult } from "../types/publishing.types";

interface CustomApiCredentials {
  url: string;
  method: "POST" | "PUT" | "PATCH";
  authType: "bearer" | "basic" | "apikey" | "oauth";
  apiKey?: string | null;
  apiSecret?: string | null;
  headers?: Record<string, string>;
  payloadMapping?: any;
  responseMapping?: any;
}

/**
 * Transform blog data based on custom payload mapping
 */
function transformPayload(
  blog: BlogPublishData,
  mapping?: any
): Record<string, any> {
  if (!mapping) {
    // Default mapping
    return {
      title: blog.title,
      content: blog.content,
      excerpt: blog.excerpt,
      slug: blog.slug,
      status: blog.status,
      featured_image: blog.featured_media,
      tags: blog.tags || [],
      categories: blog.categories || [],
    };
  }

  // Apply custom mapping
  const transformed: Record<string, any> = {};

  for (const [targetField, sourceField] of Object.entries(mapping)) {
    if (typeof sourceField === "string") {
      // Simple field mapping
      transformed[targetField] = (blog as any)[sourceField] || "";
    } else if (typeof sourceField === "object" && sourceField !== null) {
      // Nested mapping or transformation
      transformed[targetField] = sourceField;
    }
  }

  return transformed;
}

/**
 * Extract result from response based on custom response mapping
 */
function extractResult(
  response: any,
  mapping?: any
): { postId?: string; postUrl?: string; status?: string } {
  if (!mapping) {
    // Default extraction
    return {
      postId: response.data?.id || response.id,
      postUrl: response.data?.url || response.url || response.data?.link,
      status: response.data?.status || response.status,
    };
  }

  const result: { postId?: string; postUrl?: string; status?: string } = {};

  if (mapping.postId) {
    result.postId = extractNestedValue(response, mapping.postId);
  }
  if (mapping.postUrl) {
    result.postUrl = extractNestedValue(response, mapping.postUrl);
  }
  if (mapping.status) {
    result.status = extractNestedValue(response, mapping.status);
  }

  return result;
}

/**
 * Extract nested value from object using dot notation
 */
function extractNestedValue(obj: any, path: string): string | undefined {
  return path.split(".").reduce((current, key) => current?.[key], obj);
}

export async function publishToCustomApi(
  blog: BlogPublishData,
  credentials: CustomApiCredentials
): Promise<PublishResult> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(credentials.headers || {}),
    };

    // Add authentication headers
    switch (credentials.authType) {
      case "bearer":
        if (credentials.apiKey) {
          headers.Authorization = `Bearer ${credentials.apiKey}`;
        }
        break;
      case "basic":
        if (credentials.apiKey && credentials.apiSecret) {
          const authString = Buffer.from(
            `${credentials.apiKey}:${credentials.apiSecret}`
          ).toString("base64");
          headers.Authorization = `Basic ${authString}`;
        }
        break;
      case "apikey":
        if (credentials.apiKey) {
          headers["X-API-Key"] = credentials.apiKey;
        }
        break;
      case "oauth":
        // OAuth typically requires more complex flow
        // For now, assume token is in apiKey
        if (credentials.apiKey) {
          headers.Authorization = `Bearer ${credentials.apiKey}`;
        }
        break;
    }

    // Transform payload
    const payload = transformPayload(blog, credentials.payloadMapping);

    console.log(`[CustomAPI] Publishing to ${credentials.url}...`);
    console.log(`[CustomAPI] Method: ${credentials.method}`);
    console.log(`[CustomAPI] Payload:`, JSON.stringify(payload, null, 2));

    const config: AxiosRequestConfig = {
      method: credentials.method,
      url: credentials.url,
      headers,
      data: payload,
    };

    const response = await axios(config);

    console.log(`[CustomAPI] ✅ Request successful!`);
    console.log(`[CustomAPI] Status: ${response.status}`);

    // Extract result
    const result = extractResult(response, credentials.responseMapping);

    return {
      success: true,
      postId: result.postId,
      postUrl: result.postUrl,
      status: result.status || "success",
      platformResponse: response.data,
    };
  } catch (error: any) {
    console.error("[CustomAPI] ❌ Error publishing:");
    console.error("Status:", error.response?.status);
    console.error("Message:", error.response?.data || error.message);

    throw new Error(
      error.response?.data?.message ||
        error.response?.data?.error ||
        `Failed to publish to custom API: ${error.message}`
    );
  }
}

export async function testCustomApiConnection(
  credentials: CustomApiCredentials
): Promise<{ success: boolean; error?: string }> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(credentials.headers || {}),
    };

    // Add authentication headers (same as publish)
    switch (credentials.authType) {
      case "bearer":
        if (credentials.apiKey) {
          headers.Authorization = `Bearer ${credentials.apiKey}`;
        }
        break;
      case "basic":
        if (credentials.apiKey && credentials.apiSecret) {
          const authString = Buffer.from(
            `${credentials.apiKey}:${credentials.apiSecret}`
          ).toString("base64");
          headers.Authorization = `Basic ${authString}`;
        }
        break;
      case "apikey":
        if (credentials.apiKey) {
          headers["X-API-Key"] = credentials.apiKey;
        }
        break;
      case "oauth":
        if (credentials.apiKey) {
          headers.Authorization = `Bearer ${credentials.apiKey}`;
        }
        break;
    }

    // Try a simple GET or HEAD request to test connection
    const testUrl = credentials.url.replace(/\/$/, "") + "/health";

    const response = await axios.get(testUrl, {
      headers,
      validateStatus: (status) => status < 500, // Accept 2xx, 3xx, 4xx
    });

    // If we get any response, connection works
    if (response.status < 500) {
      return { success: true };
    }

    return {
      success: false,
      error: `Unexpected status: ${response.status}`,
    };
  } catch (error: any) {
    // If /health endpoint doesn't exist, try the main URL with OPTIONS
    try {
      const response = await axios.options(credentials.url, {
        headers: credentials.headers,
        validateStatus: () => true,
      });

      return { success: true };
    } catch (optionsError: any) {
      return {
        success: false,
        error:
          error.response?.data?.message ||
          error.message ||
          "Failed to connect to custom API",
      };
    }
  }
}
