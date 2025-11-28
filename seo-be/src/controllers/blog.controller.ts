import type { Request, Response } from "express";
import { ZodError } from "zod";
import { STATUS } from "@prisma/client";
import { prisma } from "../config/db.config";
import { upsertBlog, type BlogPayload } from "../config/pinecone.config";
import { inngest } from "../inngest/client";
import { KeywordTrackingService } from "../services/keyword-tracking.service";
import {
  handleValidationError,
  sendError,
  sendLegacySuccess,
  sendSuccess,
} from "../utils/response.utils";
import { uploadBlogToWordPress } from "../utils/wordpress";
import {
  CREATE_BLOG,
  GET_ALL_BLOGS,
  GET_BLOG_BY_ID,
  GET_KEYWORD_INFO,
} from "../validators/blog.validation";

export async function postBlog(req: Request, res: Response) {
  try {
    const body = req.body;

    console.log("body in postBlog ", body);

    const payload = CREATE_BLOG.parse(body);

    const business = await prisma.business.findUnique({
      where: {
        userId: payload.userId,
      },
      include: {
        User: true,
      },
    });

    if (!business) {
      return sendError(res, "Please setup your account first", 400);
    }

    const meta = await prisma.meta.create({
      data: {
        seo_title: payload.meta.seo_title,
        seo_description: payload.meta.seo_description,
        focus_keyword: payload.meta.focus_keyword || "",
        keywords: payload.meta.keywords || [],
      },
    });

    const customField = await prisma.customField.create({
      data: {
        reading_time: payload.custom_fields.reading_time || "",
        rating: payload.custom_fields.rating || 0,
      },
    });

    const wordpressCredentials = await prisma.wordPressintegration.findUnique({
      where: {
        userId: payload.userId,
      },
    });

    console.log("wordpressCredentials in postBlog ", wordpressCredentials);

    if (wordpressCredentials) {
      try {
        await uploadBlogToWordPress(payload);
        console.log("✅ Blog successfully uploaded to WordPress");
      } catch (wordpressError) {
        console.error(
          "❌ WordPress upload failed, but blog was saved to database:",
          wordpressError
        );
      }
    }

    const slug = payload.title.toLowerCase().trim().replace(/\s+/g, "-");

    // Count external links from links_created
    const externalLinksCount = payload.links_created?.length || 0;

    // Prepare analytics object with actual external links count
    const analytics = payload.analytics ? {
      ...payload.analytics,
      externalLinksCount: externalLinksCount, // Override with actual count
    } : null;

    const blog = await prisma.blog.create({
      data: {
        userId: payload.userId,
        title: payload.title,
        content: payload.content,
        excerpt: payload.excerpt,
        businessId: business.id as string,
        featured_media: payload.featured_media,
        slug: payload.slug,
        status: payload.status || STATUS.DRAFT,
        customFieldId: customField.id,
        metaId: meta.id,
        categories: payload.categories,
        tags: payload.tags,
        blogPublishDate: payload.blogPublishInfo.date,
        blogPublishTime: payload.blogPublishInfo.time,
        seoScore: payload.seoScore ?? null,
        analytics: analytics ? JSON.parse(JSON.stringify(analytics)) : null,
      },
    });

    // Trigger auto-publish if blog status is PUBLISH
    if (payload.status === STATUS.PUBLISH) {
      try {
        await inngest.send({
          name: "publishing/auto-publish",
          data: {
            blogId: blog.id,
            // userId removed - autoPublishBlogTask will use blog.userId instead
          },
        });
        console.log(`📤 Triggered auto-publish for blog ${blog.id}`);
      } catch (publishError) {
        console.error(
          `❌ Failed to trigger auto-publish for blog ${blog.id}:`,
          publishError
        );
        // Don't fail the blog creation if auto-publish fails
      }
    }

    const blogUrl = `${business.businessWebsiteUrl}blog/${slug}`;

    if (payload.links_created && payload.links_created.length > 0) {
      try {
        // Filter out links with business IDs that don't exist in our database
        const validBacklinkData = [];

        for (const link of payload.links_created) {
          // Check if the referred business ID exists in our database
          const businessExists = await prisma.business.findUnique({
            where: { id: link.businessId },
            select: { id: true },
          });

          if (businessExists) {
            validBacklinkData.push({
              sourceBlogUrl: blogUrl,
              sourceBusinessId: blog.businessId,
              referredBlogUrl: link.url,
              referredBusinessId: link.businessId,
            });
          } else {
            console.log(
              `⚠️ Skipping backlink for non-existent business ID: ${link.businessId}`
            );
          }
        }

        if (validBacklinkData.length > 0) {
          await prisma.backlinks.createMany({
            data: validBacklinkData,
          });

          console.log(
            `✅ Saved ${validBacklinkData.length} valid backlink records for blog ${blog.id}`
          );
        } else {
          console.log(
            "ℹ️ No valid backlinks to save (all referred business IDs don't exist)"
          );
        }
      } catch (backlinkError) {
        console.error(
          "❌ Backlinks creation failed, but blog was saved to database:",
          backlinkError
        );
      }
    }

    const pineconePayload: BlogPayload = {
      title: payload.title,
      content: payload.content,
      url: null,
      userId: payload.userId,
      businessId: business.id,
      tags: payload.tags,
      categories: payload.categories,
      seoDescription: payload.meta.seo_description,
    };

    upsertBlog(blog.id, pineconePayload).catch(console.error);

    // Mark keyword as used if keywordId is provided
    if (payload.keywordId) {
      try {
        await KeywordTrackingService.markKeywordAsUsed(
          payload.keywordId,
          blog.id
        );
        console.log(
          `✅ Marked keyword ${payload.keywordId} as used for blog ${blog.id}`
        );
      } catch (error) {
        console.error("❌ Failed to mark keyword as used:", error);
        // Don't fail the blog creation if keyword tracking fails
      }
    }

    return sendLegacySuccess(res, {
      message: "Blog Created",
      blogInfo: blog,
    });
  } catch (error: any) {
    console.error("❌ Error in postBlog:", error);
    console.error("❌ Error stack:", error?.stack);
    console.error("❌ Error code:", error?.code);
    console.error("❌ Error message:", error?.message);
    
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to create blog", 500, {
      message: error?.message || "Unknown error",
      code: error?.code || "UNKNOWN_ERROR",
      details: process.env.NODE_ENV === "development" ? error?.stack : undefined,
    });
  }
}

export async function generateBlogFromPlannedKeywords(
  req: Request,
  res: Response
) {
  try {
    const body = req.body;
    const payload = GET_KEYWORD_INFO.parse(body);

    const businessInfo = await prisma.business.findUnique({
      where: {
        userId: payload.userId,
      },
    });

    if (!businessInfo) {
      return sendError(res, "Business not found", 404);
    }

    await inngest.send({
      name: "blog/generate",
      data: {
        userId: payload.userId,
        keywordId: payload.keywordId,
        businessId: businessInfo.id,
      },
    });

    return sendSuccess(
      res,
      {
        status: "processing",
      },
      "Blog generation started in background"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error starting blog generation:", error);
    return sendError(res, "Failed to start blog generation", 500, error);
  }
}

/**
 * Get available languages for blog generation
 * Returns detected languages based on business context + all supported languages
 */
export async function getAvailableLanguages(req: Request, res: Response) {
  try {
    const body = req.body;
    const userId = body.userId;

    if (!userId) {
      return sendError(res, "UserId is required", 400);
    }

    const business = await prisma.business.findUnique({
      where: { userId },
      select: {
        businessCountry: true,
        businessCity: true,
        serviceArea: true,
        targetAudience: true,
        defaultLanguage: true,
        defaultLocale: true,
        supportedLanguages: true,
      },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    const {
      getDetectedLocalesForBusiness,
      getAllSupportedLocales,
      getLocaleInfo,
      validateLocaleCode,
      languageToDefaultLocale,
    } = await import("../utils/language.utils");

    const { detected, all, recommended } = getDetectedLocalesForBusiness({
      businessCountry: business.businessCountry,
      businessCity: business.businessCity,
      serviceArea: business.serviceArea,
      targetAudience: business.targetAudience,
    });

    let defaultLocale = "en-US";
    if (business.defaultLocale) {
      defaultLocale = validateLocaleCode(business.defaultLocale);
    } else if (business.defaultLanguage) {
      const businessCountry = business.businessCountry?.toUpperCase();
      defaultLocale = languageToDefaultLocale(business.defaultLanguage, businessCountry);
    }

    return sendSuccess(
      res,
      {
        detected: detected,
        all: all,
        recommended: recommended,
        defaultLanguage: business.defaultLanguage || "en",
        defaultLocale: defaultLocale,
        supportedLanguages: business.supportedLanguages || [],
      },
      "Available languages and locales retrieved successfully"
    );
  } catch (error) {
    console.error("Error getting available languages:", error);
    return sendError(res, "Failed to get available languages", 500, error);
  }
}

export async function getAllBlogs(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_ALL_BLOGS.parse(body);

    const blogs = await prisma.blog.findMany({
      where: {
        userId: payload.userId,
      },
      include: {
        business: true,
        meta: true,
        customField: true,
      },
    });

    return sendSuccess(res, { blogs: blogs }, "Blogs retrieved successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to retrieve blogs", 500, error);
  }
}

export async function getBlogById(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_BLOG_BY_ID.parse(body);

    const blog = await prisma.blog.findMany({
      where: {
        id: payload.blogId,
      },
      include: {
        customField: true,
        meta: true,
        business: true,
      },
    });

    return sendSuccess(res, { blog: blog }, "Blog retrieved successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to retrieve blog", 500, error);
  }
}

export async function triggerDailyBlogGeneration(req: Request, res: Response) {
  try {
    // Manually trigger the daily scheduler
    await inngest.send({
      name: "inngest/scheduled",
      data: {
        cron: "0 0 * * *",
        function_id: "daily-blog-scheduler",
      },
    });

    return sendSuccess(
      res,
      {
        status: "processing",
      },
      "Daily blog generation triggered manually"
    );
  } catch (error: any) {
    console.error("Error triggering daily blog generation:", error);
    return sendError(
      res,
      "Failed to trigger daily blog generation",
      500,
      error
    );
  }
}

export async function testGenerateBlog(req: Request, res: Response) {
  try {
    const body = req.body;
    const userId = body.userId;
    const keywordId = body.keywordId;

    if (!userId) {
      return sendError(res, "userId is required", 400);
    }

    const businessInfo = await prisma.business.findUnique({
      where: {
        userId: userId,
      },
      include: {
        keywords: true,
        competitiveAdvantage: true,
        competitiors: true,
        currentRanking: true,
        User: true,
        BrandAnalysis: true,
      },
    });

    if (!businessInfo) {
      return sendError(res, "Business not found", 404);
    }

    let keywordInfo;
    if (keywordId) {
      keywordInfo = await prisma.plan.findUnique({
        where: {
          id: keywordId,
        },
      });

      if (!keywordInfo) {
        return sendError(res, "Keyword not found", 404);
      }
    } else {
      keywordInfo = {
        id: "test-keyword",
        keyword: "test blog topic",
        keywordDiffculty: "10",
        keywordSearchVolume: "100",
        keywordCategory: "informational",
        keywordIntent: "informational",
      };
    }

    const selectedBlogImage = await prisma.blogImage.findFirst({
      where: {
        businessId: businessInfo.id,
        isSelected: true,
      },
    });

    const brandData = businessInfo.BrandAnalysis
      ? {
          primaryColors: businessInfo.BrandAnalysis.primaryColors,
          secondaryColors: businessInfo.BrandAnalysis.secondaryColors,
          fontFamily: businessInfo.BrandAnalysis.fontFamily,
          logoUrl: businessInfo.BrandAnalysis.logoUrl,
          logoAltText: businessInfo.BrandAnalysis.logoAltText,
          selectedBlogImageUrl: selectedBlogImage?.imageUrl || null,
        }
      : null;

    const { validateLocaleCode, languageToDefaultLocale } = await import(
      "../utils/language.utils"
    );

    let localeCode = "en-US";
    if (businessInfo.defaultLocale) {
      localeCode = validateLocaleCode(businessInfo.defaultLocale);
    } else if (businessInfo.defaultLanguage) {
      const businessCountry = businessInfo.businessCountry?.toUpperCase();
      localeCode = languageToDefaultLocale(
        businessInfo.defaultLanguage,
        businessCountry
      );
    }

    const validLocale = validateLocaleCode(localeCode);

    const { generateBlogFromKeywordLLM } = await import(
      "../llm/keywords/generate-blog-from-keyword"
    );

    const blogContent = await generateBlogFromKeywordLLM(
      JSON.stringify(businessInfo),
      JSON.stringify(keywordInfo),
      userId,
      businessInfo.id,
      {
        businessCity: businessInfo.businessCity || "",
        businessState: businessInfo.businessState || "",
        businessCountry: businessInfo.businessCountry || "",
        businessAddress: businessInfo.businessAddress || "",
      },
      brandData,
      validLocale
    );

    return sendSuccess(
      res,
      {
        blogContent: blogContent,
        message: "Blog generated successfully (TEST MODE)",
      },
      "Test blog generation completed"
    );
  } catch (error: any) {
    console.error("Error in test blog generation:", error);
    return sendError(res, "Failed to generate test blog", 500, {
      message: error?.message || "Unknown error",
      stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
    });
  }
}
