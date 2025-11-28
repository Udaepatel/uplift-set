import { GoogleGenAI } from "@google/genai";
import axios from "axios";
import { uploadBase64Image } from "../../../lib/cloudinary";

interface ImageResult {
  imageUrl: string;
  altText: string;
  source: "gemini" | "unsplash";
  width?: number;
  height?: number;
  photographer?: string;
  photographerUrl?: string;
}

interface ImageGenerationOptions {
  query: string;
  referenceImageUrl?: string | null;
}

async function downloadImageAsBase64(
  imageUrl: string
): Promise<{ data: string; mimeType: string }> {
  try {
    const response = await axios.get(imageUrl, {
      responseType: "arraybuffer",
      timeout: 10000,
    });

    const buffer = Buffer.from(response.data);
    const base64 = buffer.toString("base64");

    const contentType = response.headers["content-type"] || "image/jpeg";
    const mimeType = contentType.split(";")[0];

    return { data: base64, mimeType };
  } catch (error) {
    console.error("Failed to download reference image:", error);
    throw new Error("Failed to download reference image");
  }
}

export async function generateWithGemini(
  options: ImageGenerationOptions
): Promise<ImageResult[]> {
  console.log(`🧠 Generating high-quality image with Gemini...`);
  console.log(`📝 Prompt: ${options.query}...`);

  const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_API_KEY,
  });

  let contents: any = options.query;

  if (options.referenceImageUrl) {
    try {
      console.log(`📸 Using reference image: ${options.referenceImageUrl}`);
      const referenceImage = await downloadImageAsBase64(
        options.referenceImageUrl
      );

      const enhancedQuery = `Generate a image matching the style, composition, lighting, color palette, and visual aesthetic of the provided reference image. The reference image shows the desired style - match its look and feel exactly. ${options.query}`;

      contents = [
        {
          text: enhancedQuery,
        },
        {
          inlineData: {
            data: referenceImage.data,
            mimeType: referenceImage.mimeType,
          },
        },
      ];
    } catch (error) {
      console.error(
        "Failed to load reference image, generating without it:",
        error
      );
      contents = options.query;
    }
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents,
  });

  const candidate = response.candidates?.[0];
  const images: ImageResult[] = [];

  for (const part of candidate?.content?.parts ?? []) {
    if (part.inlineData) {
      const { data, mimeType } = part.inlineData;
      const base64Uri = `data:${mimeType};base64,${data}`;
      console.log(`   - Uploading generated image to Cloudinary...`);
      const imageUrl = await uploadBase64Image(base64Uri);
      console.log(`   - Image uploaded: ${imageUrl.substring(0, 50)}...`);
      images.push({
        imageUrl,
        altText: options.query.substring(0, 150),
        source: "gemini",
      });
    }
  }

  if (!images.length) {
    throw new Error("Gemini did not return an image");
  }

  return images;
}

export async function fetchFromUnsplash(query: string): Promise<ImageResult[]> {
  console.log(`📸 Fetching image from Unsplash...`);

  if (!process.env.UNSPLASH_ACCESS_KEY) {
    throw new Error("UNSPLASH_ACCESS_KEY is not set in environment variables");
  }

  const response = await axios.get("https://api.unsplash.com/search/photos", {
    params: {
      query: query,
      per_page: 1,
      orientation: "landscape",
    },
    headers: {
      Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`,
    },
    timeout: 10000,
  });

  const results = response.data.results;

  if (!results || results.length === 0) {
    throw new Error("No images found on Unsplash for this query");
  }

  const photo = results[0];

  return [
    {
      imageUrl: photo.urls.regular,
      altText: photo.alt_description || photo.description || query,
      source: "unsplash",
      width: photo.width,
      height: photo.height,
      photographer: photo.user.name,
      photographerUrl: photo.user.links.html,
    },
  ];
}
