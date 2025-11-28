import { tool } from "@langchain/core/tools";
import axios from "axios";
import z, { ZodError } from "zod";
import { prisma } from "../../config/db.config";
import {
  findRelevantLinks,
  type BlogPayload,
  type CandidateLink,
} from "../../config/pinecone.config";
import { BASE_WEBSITE_URL } from "../../utils/constants";
import { CREATE_BLOG, GET_ALL_BLOGS } from "../../validators/blog.validation";
import {
  fetchFromUnsplash,
  generateWithGemini,
} from "./images-tool/images.tool";

function calculateSEOScore(data: {
  title: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  excerpt: string;
  slug: string;
  metaKeywords?: string[];
}): number {
  let score = 0;
  const maxScore = 100;

  const keywordLower = data.focusKeyword.toLowerCase();
  const titleLower = data.title.toLowerCase();
  const contentLower = data.content.toLowerCase();
  const seoTitleLower = data.seoTitle.toLowerCase();
  const seoDescLower = data.seoDescription.toLowerCase();
  const excerptLower = data.excerpt.toLowerCase();
  const slugLower = data.slug.toLowerCase();

  // 1. Title Optimization (15 points)
  const titleLength = data.title.length;
  if (titleLength >= 30 && titleLength <= 60) {
    score += 10;
  } else if (titleLength > 0 && titleLength < 70) {
    score += 5;
  }
  if (titleLower.includes(keywordLower)) {
    score += 5;
  }

  // 2. SEO Title (15 points) - ENHANCED
  const seoTitleLength = data.seoTitle.length;
  if (seoTitleLength >= 30 && seoTitleLength <= 60) {
    score += 10;
  } else if (seoTitleLength > 0 && seoTitleLength < 70) {
    score += 5;
  }
  if (seoTitleLower.includes(keywordLower)) {
    score += 5;
  }

  // 3. SEO Description (15 points) - ENHANCED
  const seoDescLength = data.seoDescription.length;
  if (seoDescLength >= 120 && seoDescLength <= 160) {
    score += 10;
  } else if (seoDescLength > 0 && seoDescLength < 165) {
    score += 5;
  }
  if (seoDescLower.includes(keywordLower)) {
    score += 5;
  }

  // 4. Focus Keyword in Content (15 points)
  if (keywordLower && keywordLower.trim().length > 0) {
    const keywordCount = (contentLower.match(new RegExp(keywordLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
    
    if (keywordCount >= 3 && keywordCount <= 10) {
      score += 15;
    } else if (keywordCount >= 1 && keywordCount < 15) {
      score += 10;
    } else if (keywordCount > 0) {
      score += 5;
    }
  }

  // 5. Content Length (20 points) - ENHANCED
  const wordCount = data.content.split(/\s+/).filter(word => word.length > 0).length;
  if (wordCount >= 2000) {
    score += 20;
  } else if (wordCount >= 1000) {
    score += 18;
  } else if (wordCount >= 500) {
    score += 12;
  } else if (wordCount >= 300) {
    score += 8;
  } else if (wordCount >= 200) {
    score += 5;
  }

  // 6. Slug Optimization (15 points) - ENHANCED
  if (data.slug.length > 0 && data.slug.length <= 50) {
    score += 10;
  } else if (data.slug.length > 0) {
    score += 5;
  }
  const keywordSlug = keywordLower.replace(/\s+/g, '-');
  if (slugLower.includes(keywordSlug)) {
    score += 5;
  }

  // 7. Excerpt/Description (15 points) - ENHANCED
  const excerptLength = data.excerpt.length;
  if (excerptLength >= 120 && excerptLength <= 160) {
    score += 10;
  } else if (excerptLength > 0) {
    score += 5;
  }
  if (excerptLower.includes(keywordLower)) {
    score += 5;
  }

  // 8. Heading Structure (15 points) - ENHANCED
  const h1Count = (data.content.match(/<h1[^>]*>/gi) || []).length;
  const h2Count = (data.content.match(/<h2[^>]*>/gi) || []).length;
  const h3Count = (data.content.match(/<h3[^>]*>/gi) || []).length;
  
  if (h1Count === 1) {
    score += 5;
    const h1Matches = data.content.match(/<h1[^>]*>(.*?)<\/h1>/gi);
    if (h1Matches && h1Matches.some(h1 => h1.toLowerCase().includes(keywordLower))) {
      score += 2;
    }
  }
  if (h2Count >= 2) {
    score += 5;
    const h2Matches = data.content.match(/<h2[^>]*>(.*?)<\/h2>/gi);
    if (h2Matches && h2Matches.some(h2 => h2.toLowerCase().includes(keywordLower))) {
      score += 3;
    }
  }
  if (h3Count >= 3) {
    score += 2;
  }

  // 9. Internal/External Links (10 points) - NEW
  const linkCount = (data.content.match(/<a[^>]*href=["']([^"']+)["'][^>]*>/gi) || []).length;
  if (linkCount >= 5) {
    score += 10;
  } else if (linkCount >= 3) {
    score += 7;
  } else if (linkCount >= 1) {
    score += 4;
  }

  // 10. Images with Alt Text (10 points) - NEW
  const imageCount = (data.content.match(/<img[^>]*>/gi) || []).length;
  const imagesWithAlt = (data.content.match(/<img[^>]*alt=["']([^"']+)["'][^>]*>/gi) || []).length;
  if (imageCount > 0) {
    const altTextRatio = imagesWithAlt / imageCount;
    if (altTextRatio === 1) {
      score += 10;
    } else if (altTextRatio >= 0.8) {
      score += 7;
    } else if (altTextRatio >= 0.5) {
      score += 4;
    }
    const altTexts = data.content.match(/<img[^>]*alt=["']([^"']+)["'][^>]*>/gi) || [];
    if (altTexts.some(alt => alt.toLowerCase().includes(keywordLower))) {
      score += 2;
    }
  }

  // 11. Schema Markup / JSON-LD (5 points) - NEW
  if (data.content.includes('application/ld+json') || data.content.includes('schema.org')) {
    score += 5;
  }

  // 12. Meta Keywords (5 points) - NEW
  if (data.metaKeywords && data.metaKeywords.length >= 3) {
    score += 5;
  }

  return Math.min(score, maxScore);
}

const GEMINI_API_KEY = process.env.GOOGLE_API_KEY;
const GEMINI_MODEL = "gemini-2.5-flash-image";
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

export const getPreviousBlogs = tool(
  async (userId: any) => {
    try {
      const payload = GET_ALL_BLOGS.parse(userId);

      const blogs = await prisma.blog.findMany({
        where: {
          userId: payload.userId,
        },
      });

      const sitemapUrl = await prisma.sitemapUrls.findUnique({
        where: {
          userId: payload.userId,
        },
      });

      const data = {
        blogs: blogs,
        sitemap: sitemapUrl,
      };

      return JSON.stringify(data);
    } catch (error: any) {
      const errorMessage = `Tool execution failed: ${error.message}`;
      console.error(errorMessage);
      return errorMessage;
    }
  },
  {
    name: "get-previous-blogs",
    description:
      "This tool will help you to find previous blogs on this topic or business",
    schema: GET_ALL_BLOGS,
  }
);

export const saveBlogInDb = tool(
  async (structuredJson: any) => {
    try {
      const payload = CREATE_BLOG.parse(structuredJson);

      // Calculate SEO score before saving
      const seoScore = calculateSEOScore({
        title: payload.title,
        content: payload.content,
        seoTitle: payload.meta.seo_title,
        seoDescription: payload.meta.seo_description,
        focusKeyword: payload.meta.focus_keyword,
        excerpt: payload.excerpt,
        slug: payload.slug,
        metaKeywords: payload.meta.keywords,
      });

      console.log(`📊 Calculated SEO Score: ${seoScore}/100`);

      // Add SEO score to payload
      const payloadWithScore = {
        ...payload,
        seoScore: seoScore,
      };

      console.log("Tool: Sending validated data to the API endpoint...");

      const response = await axios.post(
        `${BASE_WEBSITE_URL}/api/v1/blog/new`,
        payloadWithScore,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.data;

      console.log("Tool: API call successful.", result.message);
      return result.message || "Blog Uploaded & Saved";
    } catch (error: any) {
      if (error instanceof ZodError) {
        const flattenedErrors = z.flattenError(error);
        console.log(flattenedErrors);
      }

      console.log(error);
      const errorMessage = `Tool execution failed here: ${error.message}`;
      console.error("failed", errorMessage);
      return errorMessage;
    }
  },
  {
    name: "save-blog-info",
    description:
      "This is the final tool to be used. It takes the complete, structured business data JSON and saves it to the database by calling the secure API endpoint. It should only be called once all information has been gathered and structured.",
    schema: CREATE_BLOG,
  }
);

// export const getImagesForBlog = tool(
//   async ({ query }: any) => {
//     try {
//       console.log(`Searching Pexels for images with query: "${query}"`);

//       const response = await pexelsClient.photos.search({
//         query: query,
//         per_page: 3,
//         orientation: "landscape",
//       });

//       if ("error" in response || response.photos.length === 0) {
//         console.warn(`No images found for query: "${query}"`);
//         return "No images were found for that query. Please try a different or more descriptive query.";
//       }

//       const simplifiedPhotos = response.photos.map((photo) => ({
//         imageUrl: photo.src.large2x,
//         altText: photo.alt,
//         photographer: photo.photographer,
//       }));

//       return JSON.stringify(simplifiedPhotos);
//     } catch (error) {
//       console.error("Error fetching images from Pexels API:", error);
//       return "There was an error connecting to the Pexels API. Please check the server logs.";
//     }
//   },
//   {
//     name: "get-images-for-blog",
//     description:
//       "Use this tool to find relevant, high-quality images for a blog post. Provide a descriptive, photorealistic search query to find the best results (e.g., 'a diverse team of software developers collaborating in a modern office').",
//     schema: z.object({
//       query: z
//         .string()
//         .describe(
//           "A descriptive search query used to find a suitable stock photo."
//         ),
//     }),
//   }
// );

export const getImagesForBlog = tool(
  async (input: any) => {
    try {
      const { query } = input;

      console.log(`🎨 Generating high-quality image`);
      console.log(`${query}"`);

      try {
        const images = await generateWithGemini({ query });
        console.log(`✅ Successfully generated image with Gemini`);
        return JSON.stringify({
          success: true,
          images,
          source: "gemini",
        });
      } catch (geminiError: any) {
        const isQuotaError =
          geminiError.message?.includes("429") ||
          geminiError.message?.includes("quota") ||
          geminiError.message?.includes("RESOURCE_EXHAUSTED");

        // Fallback to Unsplash if Gemini fails
        if (isQuotaError) {
          console.log(`⚠️ Gemini quota exceeded, falling back to Unsplash...`);
        } else {
          console.log(
            `⚠️ Gemini failed (${geminiError.message}), falling back to Unsplash...`
          );
        }

        try {
          const images = await fetchFromUnsplash(query);
          console.log(`✅ Successfully fetched image from Unsplash`);
          return JSON.stringify({
            success: true,
            images,
            source: "unsplash",
            fallback: true,
            originalError: isQuotaError ? "Gemini quota exceeded" : undefined,
          });
        } catch (unsplashError: any) {
          console.error(`❌ Unsplash also failed:`, unsplashError.message);
          throw new Error(
            `Both Gemini and Unsplash failed. Gemini: ${geminiError.message}, Unsplash: ${unsplashError.message}`
          );
        }
      }
    } catch (error: any) {
      console.error("❌ Error generating image:", error.message);
      return JSON.stringify({
        success: false,
        error: error.message,
      });
    }
  },
  {
    name: "get-images-for-blog",
    description: `Generates high-quality blog images using Google Gemini AI.
    
    CRITICAL: The query MUST be in the same language and locale variant as the blog content.
    - Use locale-appropriate spelling (e.g., "colour" for en-CA, "color" for en-US)
    - Use locale-appropriate terminology (e.g., "Toronto" for en-CA, "New York" for en-US)
    - Include locale-specific cultural context
    - Translate all terms to the target locale's language if not English
    
    Provide extremely detailed, descriptive prompts for best results. Falls back to Unsplash if Gemini is unavailable. Focus on natural language descriptions with composition details, mood, style, and visual elements.`,
    schema: z.object({
      query: z
        .string()
        .describe(
          "DETAILED, SPECIFIC description in the TARGET LOCALE language and variant. Include: composition, layout, visual elements, colors (natural descriptions like 'vibrant blue' NOT hex codes), lighting, mood, atmosphere, style, and specific details. MUST use locale-appropriate spelling and terminology. Example: 'A clean, modern vector illustration of cloud architecture with three layers, using professional blue tones with subtle gradients, geometric shapes with soft shadows on white background, high-quality corporate tech aesthetic' (in target locale language)"
        ),
    }),
  }
);

const FIND_LINKS_SCHEMA = z.object({
  currentBusinessId: z
    .string()
    .describe(
      "The unique ID of the business for which the blog is being written."
    ),
  newBlogContent: z.object({
    title: z.string(),
    content: z.string(),
    tags: z.array(z.string()).optional(),
    categories: z.array(z.string()).optional(),
    seoDescription: z.string().optional(),
  }),
  scope: z
    .enum(["INTERNAL", "EXTERNAL"])
    .describe(
      "Specify 'INTERNAL' to find links within the same business, or 'EXTERNAL' to find links from other businesses on the platform."
    ),
});
export const findRelevantLinksTool = tool(
  async (input: unknown): Promise<string> => {
    try {
      const validatedInput = FIND_LINKS_SCHEMA.parse(input);

      const payloadForEmbedding: BlogPayload = {
        title: validatedInput.newBlogContent.title,
        content: validatedInput.newBlogContent.content,
        tags: validatedInput.newBlogContent.tags ?? [],
        categories: validatedInput.newBlogContent.categories ?? [],
        seoDescription: validatedInput.newBlogContent.seoDescription ?? "",
        url: "",
        userId: "",
        businessId: validatedInput.currentBusinessId,
      };

      const tempId = `temp-${Date.now()}`;

      const links: CandidateLink[] = await findRelevantLinks(
        tempId,
        validatedInput.currentBusinessId,
        payloadForEmbedding,
        validatedInput.scope
      );

      if (links.length === 0) {
        return `No relevant ${validatedInput.scope.toLowerCase()} links were found.`;
      }

      console.log(links);

      return JSON.stringify(links);
    } catch (error: any) {
      const errorMessage = `Tool execution failed: ${error.message}`;
      console.error(errorMessage);
      return errorMessage;
    }
  },
  {
    name: "find-relevant-links-for-interlinking",
    description:
      "Use this tool AFTER generating a draft of a blog post to find relevant articles for interlinking. Provide the new blog's content and specify the scope ('INTERNAL' or 'EXTERNAL') to get a list of relevant article titles and URLs.",
    schema: FIND_LINKS_SCHEMA,
  }
);

const FIND_ALL_LINKS_SCHEMA = z.object({
  currentBusinessId: z
    .string()
    .describe(
      "The unique ID of the business for which the blog is being written."
    ),
  newBlogContent: z.object({
    title: z.string(),
    content: z.string(),
    tags: z.array(z.string()).optional(),
    categories: z.array(z.string()).optional(),
    seoDescription: z.string().optional(),
  }),
});

export const findAllRelevantLinksTool = tool(
  async (input: unknown): Promise<string> => {
    try {
      const validatedInput = FIND_ALL_LINKS_SCHEMA.parse(input);

      const payloadForEmbedding: BlogPayload = {
        title: validatedInput.newBlogContent.title,
        content: validatedInput.newBlogContent.content,
        tags: validatedInput.newBlogContent.tags ?? [],
        categories: validatedInput.newBlogContent.categories ?? [],
        seoDescription: validatedInput.newBlogContent.seoDescription ?? "",
        url: "",
        userId: "",
        businessId: validatedInput.currentBusinessId,
      };

      const tempId = `temp-${Date.now()}`;

      const [internalLinks, externalLinks] = await Promise.all([
        findRelevantLinks(
          tempId,
          validatedInput.currentBusinessId,
          payloadForEmbedding,
          "INTERNAL"
        ),
        findRelevantLinks(
          tempId,
          validatedInput.currentBusinessId,
          payloadForEmbedding,
          "EXTERNAL"
        ),
      ]);

      const result = {
        internal: internalLinks.length > 0 ? internalLinks : [],
        external: externalLinks.length > 0 ? externalLinks : [],
      };

      console.log(`✅ Found ${internalLinks.length} internal and ${externalLinks.length} external links`);

      return JSON.stringify(result);
    } catch (error: any) {
      const errorMessage = `Tool execution failed: ${error.message}`;
      console.error(errorMessage);
      return errorMessage;
    }
  },
  {
    name: "find-all-relevant-links",
    description:
      "Use this tool AFTER generating a draft to find BOTH internal and external relevant articles for interlinking in ONE call. Returns both INTERNAL and EXTERNAL links together. Much faster than calling separately. Returns: { internal: [...], external: [...] }",
    schema: FIND_ALL_LINKS_SCHEMA,
  }
);

const BATCH_IMAGES_SCHEMA = z.object({
  queries: z
    .array(z.string())
    .length(3)
    .describe(
      "Array of exactly 3 detailed image descriptions. First is for featured image, second and third are for body images. Each query MUST be in the target locale language and variant."
    ),
  referenceImageUrl: z
    .string()
    .optional()
    .describe(
      "Optional URL of a reference image to match the style. Use this if provided to generate images that match your existing blog image style."
    ),
});

export const getBatchImagesForBlog = tool(
  async (input: any) => {
    try {
      const { queries, referenceImageUrl } = BATCH_IMAGES_SCHEMA.parse(input);

      if (!Array.isArray(queries) || queries.length !== 3) {
        return JSON.stringify({
          success: false,
          error: "Exactly 3 image queries are required",
        });
      }

      console.log(`🎨 Generating 3 images in parallel...`);
      if (referenceImageUrl) {
        console.log(`📸 Using reference image: ${referenceImageUrl}`);
      }

      const imagePromises = queries.map(async (query, index) => {
        try {
          console.log(`🎨 Generating image ${index + 1}: ${query.substring(0, 50)}...`);
          
          try {
            const images = await generateWithGemini({
              query,
              referenceImageUrl: referenceImageUrl || null,
            });
            console.log(`✅ Image ${index + 1} generated with Gemini`);
            return {
              success: true,
              images,
              source: "gemini",
              index: index + 1,
            };
          } catch (geminiError: any) {
            const isQuotaError =
              geminiError.message?.includes("429") ||
              geminiError.message?.includes("quota") ||
              geminiError.message?.includes("RESOURCE_EXHAUSTED");

            if (isQuotaError) {
              console.log(`⚠️ Gemini quota exceeded for image ${index + 1}, falling back to Unsplash...`);
            } else {
              console.log(
                `⚠️ Gemini failed for image ${index + 1}, falling back to Unsplash...`
              );
            }

            try {
              const images = await fetchFromUnsplash(query);
              console.log(`✅ Image ${index + 1} fetched from Unsplash`);
              return {
                success: true,
                images,
                source: "unsplash",
                fallback: true,
                index: index + 1,
                originalError: isQuotaError ? "Gemini quota exceeded" : undefined,
              };
            } catch (unsplashError: any) {
              console.error(`❌ Unsplash also failed for image ${index + 1}:`, unsplashError.message);
              return {
                success: false,
                error: `Both Gemini and Unsplash failed. Gemini: ${geminiError.message}, Unsplash: ${unsplashError.message}`,
                index: index + 1,
              };
            }
          }
        } catch (error: any) {
          console.error(`❌ Error generating image ${index + 1}:`, error.message);
          return {
            success: false,
            error: error.message,
            index: index + 1,
          };
        }
      });

      const results = await Promise.all(imagePromises);

      const successCount = results.filter((r) => r.success).length;
      console.log(`✅ Successfully generated ${successCount}/3 images`);

      return JSON.stringify({
        success: successCount > 0,
        images: results,
        totalGenerated: successCount,
      });
    } catch (error: any) {
      console.error("❌ Error in batch image generation:", error.message);
      return JSON.stringify({
        success: false,
        error: error.message,
      });
    }
  },
  {
    name: "get-batch-images-for-blog",
    description: `Generates 3 high-quality blog images in PARALLEL (much faster than individual calls).
    
    🚨 CRITICAL DIVERSITY REQUIREMENT: Each image MUST be visually DISTINCT:
    - Image 1 (Featured): WIDE SHOT or OVERVIEW - Main topic in full context
    - Image 2 (Body 1): CLOSE-UP or DETAIL SHOT - Specific component, process, or detail
    - Image 3 (Body 2): DIFFERENT ANGLE/SCENE - Different perspective, setting, or application
    
    NO DUPLICATION: If Image 1 shows "X on plate", Image 2 should NOT show "X on plate from different angle"
    Instead: Image 1 = "X on plate", Image 2 = "ingredients being prepared", Image 3 = "restaurant scene"
    
    CRITICAL: All queries MUST be in the same language and locale variant as the blog content.
    - Use locale-appropriate spelling (e.g., "colour" for en-CA, "color" for en-US)
    - Use locale-appropriate terminology
    - Include locale-specific cultural context
    
    Provide exactly 3 detailed, descriptive prompts with:
    - Different compositions (wide vs close-up vs side view)
    - Different visual elements (overview vs detail vs scene)
    - Different lighting/mood
    - Different perspectives
    
    Each query should be extremely detailed with composition, mood, style, and visual elements. Falls back to Unsplash if Gemini is unavailable.`,
    schema: BATCH_IMAGES_SCHEMA,
  }
);
