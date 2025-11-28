import { GoogleGenAI } from "@google/genai";
import type { BrandData } from "./brand-analysis.service";

export class AIImageGeneratorService {
  private genAI: GoogleGenAI;

  constructor() {
    this.genAI = new GoogleGenAI({
      apiKey: process.env.GOOGLE_API_KEY!,
    });
  }

  async generateCoverImage(
    keyword: string,
    brandData: BrandData
  ): Promise<string> {
    try {
      console.log(`🎨 Generating cover image for keyword: ${keyword}`);

      const prompt = this.buildCoverImagePrompt(keyword, brandData);

      const response = await this.genAI.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: prompt,
      });

      const candidate = response.candidates?.[0];
      const imageUrl = await this.extractAndSaveImage(candidate, "cover");

      console.log(`✅ Cover image generated: ${imageUrl}`);
      return imageUrl;
    } catch (error) {
      console.error("❌ Error generating cover image:", error);
      return await this.getFallbackImage(keyword);
    }
  }

  async generateReferenceImage(brandData: BrandData): Promise<string> {
    try {
      console.log(`🎨 Generating reference image for brand validation`);

      const prompt = this.buildReferenceImagePrompt(brandData);

      const response = await this.genAI.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: prompt,
      });

      const candidate = response.candidates?.[0];
      const imageUrl = await this.extractAndSaveImage(candidate, "reference");

      console.log(`✅ Reference image generated: ${imageUrl}`);
      return imageUrl;
    } catch (error) {
      console.error("❌ Error generating reference image:", error);
      return await this.getFallbackImage("business");
    }
  }

  async generateBlogImages(
    content: string,
    brandData: BrandData
  ): Promise<string[]> {
    try {
      console.log(`🎨 Generating blog images for content`);

      const imagePrompts = this.extractImagePrompts(content);
      const images: string[] = [];

      for (const prompt of imagePrompts.slice(0, 3)) {
        try {
          const imageUrl = await this.generateSingleImage(prompt, brandData);
          images.push(imageUrl);
          console.log(`✅ Blog image generated: ${imageUrl}`);
        } catch (error) {
          console.error("❌ Error generating blog image:", error);
        }
      }

      return images;
    } catch (error) {
      console.error("❌ Error generating blog images:", error);
      return [];
    }
  }

  private buildReferenceImagePrompt(brandData: BrandData): string {
    const colorScheme = brandData.primaryColors.join(", ");
    const fontInfo = brandData.fontFamily
      ? `Font style: ${brandData.fontFamily}`
      : "";

    return `Create a professional business reference image using brand colors: ${colorScheme}. 
             ${fontInfo}
             High quality, 1200x630px, suitable for business content.
             Make it generic and professional without specific text or topics.
             Use modern design principles and ensure the image represents professional business branding.
             The image should be versatile and suitable for various business contexts.`;
  }

  private buildCoverImagePrompt(keyword: string, brandData: BrandData): string {
    const colorScheme = brandData.primaryColors.join(", ");
    const fontInfo = brandData.fontFamily
      ? `Font style: ${brandData.fontFamily}`
      : "";

    return `Create a professional cover image for a blog post about "${keyword}". 
             Brand colors: ${colorScheme}. 
             ${fontInfo}
             High quality, 1200x630px, suitable for social media sharing.
             Make it visually appealing and relevant to the topic.
             Use modern design principles and ensure the image is professional and engaging.`;
  }

  private extractImagePrompts(content: string): string[] {
    const sentences = content.split(".").slice(0, 10);
    const topics = sentences
      .map((sentence) => sentence.trim().substring(0, 100))
      .filter((topic) => topic.length > 20);

    return topics.map((topic) => `Create an informative image about: ${topic}`);
  }

  private async generateSingleImage(
    prompt: string,
    brandData: BrandData
  ): Promise<string> {
    const colorInfo = brandData.primaryColors.join(", ");
    const fontInfo = brandData.fontFamily
      ? `Font style: ${brandData.fontFamily}`
      : "";

    const fullPrompt = `${prompt}. 
                        Brand colors: ${colorInfo}. 
                        ${fontInfo}
                        High quality, 800x600px.
                        Make it professional and relevant to the content.`;

    const response = await this.genAI.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: fullPrompt,
    });

    const candidate = response.candidates?.[0];
    return await this.extractAndSaveImage(candidate, "internal");
  }

  private async extractAndSaveImage(
    candidate: any,
    type: string
  ): Promise<string> {
    try {
      for (const part of candidate?.content?.parts ?? []) {
        if (part.inlineData) {
          const { data, mimeType } = part.inlineData;
          const base64Uri = `data:${mimeType};base64,${data}`;

          const { uploadBase64Image } = await import("../lib/cloudinary");
          const imageUrl = await uploadBase64Image(base64Uri);

          console.log(`📸 Generated ${type} image URL: ${imageUrl}`);
          return imageUrl;
        }
      }

      throw new Error("No image generated");
    } catch (error) {
      console.error("❌ Error extracting and saving image:", error);
      throw error;
    }
  }

  private async saveGeneratedImage(
    response: any,
    type: string
  ): Promise<string> {
    try {
      const timestamp = Date.now();
      const imageUrl = `https://example.com/generated-${type}-${timestamp}.jpg`;

      console.log(`📸 Generated image URL: ${imageUrl}`);
      return imageUrl;
    } catch (error) {
      console.error("❌ Error saving generated image:", error);
      throw error;
    }
  }

  private async getFallbackImage(keyword: string): Promise<string> {
    try {
      const fallbackUrl = `https://images.unsplash.com/photo-${keyword}-fallback`;
      console.log(`🔄 Using fallback image: ${fallbackUrl}`);
      return fallbackUrl;
    } catch (error) {
      console.error("❌ Error getting fallback image:", error);

      return "https://via.placeholder.com/1200x630/007bff/ffffff?text=Blog+Image";
    }
  }

  private async uploadToCloudinary(
    imageData: any,
    type: string
  ): Promise<string> {
    return `https://cloudinary.com/placeholder-${type}-${Date.now()}.jpg`;
  }
}
