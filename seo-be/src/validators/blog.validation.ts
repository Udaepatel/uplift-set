import z from "zod";

export const CREATE_BLOG = z.object({
  userId: z.string(),
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  status: z.enum(["DRAFT", "PUBLISH"]).default("DRAFT"),
  author: z.string().min(1, "Author name is required"),
  content: z.string().min(1, "Content is required"),
  excerpt: z.string(),
  categories: z.array(z.string()),
  tags: z.array(z.string()),
  featured_media: z.string(),
  keywordId: z.string().optional(),
  seoScore: z.number().int().min(0).max(100).optional(),
  analytics: z.object({
    contentQualityScore: z.number().int().min(0).max(100), // LLM-generated (0-100)
    rankingPotential: z.enum(["HIGH", "MEDIUM", "LOW"]), // LLM-generated
    conversionPotential: z.enum(["HIGH", "MEDIUM", "LOW"]), // LLM-generated
    externalLinksCount: z.number().int().min(0), // Count from links_created array
  }).optional(),

  meta: z.object({
    seo_title: z.string().min(1, "SEO title is required"),
    seo_description: z.string().min(1, "SEO description is required"),
    focus_keyword: z.string(),
    keywords: z.array(z.string()),
  }),

  custom_fields: z.object({
    reading_time: z.string(),
    rating: z.number().int().min(0).max(10),
  }),

  blogPublishInfo: z.object({
    date: z.string(),
    time: z.string(),
  }),

  links_created: z
    .array(
      z.object({
        url: z.string(),
        businessId: z.string(),
      })
    )
    .optional(),
});

export const GET_ALL_BLOGS = z
  .object({
    userId: z.string(),
  })
  .strict();

export const GET_BLOG_BY_ID = z
  .object({
    blogId: z.string(),
  })
  .strict();

export const GET_KEYWORD_INFO = z
  .object({
    keywordId: z.string(),
    userId: z.string(),
  })
  .strict();
