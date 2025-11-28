import type { Request, Response } from "express";
import { z, ZodError } from "zod";
import { prisma } from "../config/db.config";
import {
  upsertBusinessProfile,
  upsertSitemapUrls,
} from "../config/pinecone.config";
import { inngest } from "../inngest/client";
import {
  extractDesignInfoFromPayload,
  mapWebsiteAnalysisToBusiness,
} from "../utils/business-mapper.utils";
import {
  handleValidationError,
  sendError,
  sendLegacySuccess,
  sendSuccess,
} from "../utils/response.utils";
import {
  discoverSitemapUrl,
  fetchSitemapUrls,
} from "../utils/tools.utils";
import { saveWebsiteAnalysis } from "../utils/website-analysis.utils";
import {
  CREATE_BUSINESS,
  GET_BUSINESS_INFO,
  GET_SITEMAP_URL,
  WEBSITE_ANALYSIS,
} from "../validators/business.validation";

export async function createBusiness(req: Request, res: Response) {
  try {
    const body = req.body;
    
    // Extract rawWebsiteAnalysis if provided (from LLM tool)
    let websiteAnalysisData = null;
    let payload: z.infer<typeof CREATE_BUSINESS>;
    
    if (body.rawWebsiteAnalysis) {
      // Transform website analysis to business format (includes DataForSEO ranking call)
      websiteAnalysisData = WEBSITE_ANALYSIS.parse(body.rawWebsiteAnalysis);
      
      console.log("🔄 Transforming website analysis to business format...");
      const transformedPayload = await mapWebsiteAnalysisToBusiness(
        websiteAnalysisData,
        websiteAnalysisData.userId
      );
      
      // Merge with any additional fields from body (like designInfo)
      const finalPayload = {
        ...transformedPayload,
        designInfo: body.designInfo,
        rawWebsiteAnalysis: body.rawWebsiteAnalysis,
      };
      
      // Validate the transformed payload
      payload = CREATE_BUSINESS.parse(finalPayload);
      console.log("✅ Website analysis transformed and validated");
    } else {
      // Handle direct CREATE_BUSINESS payload (if called from elsewhere)
      payload = CREATE_BUSINESS.parse(body);
    }

    const existingBusiness = await prisma.business.findUnique({
      where: {
        businessName: payload.businessName,
      },
    });

    if (existingBusiness) {
      return sendError(
        res,
        "Business name already exists. Please try a different name.",
        409
      );
    }

    const business = await prisma.business.create({
      data: {
        businessName: payload.businessName,
        businessDescription: payload.businessDescription,
        businessType: payload.businessType,
        businessWebsiteUrl: payload.websiteURL,
        userId: payload.userId,
        // Geographic Information (optional - extracted during onboarding)
        businessAddress: payload.businessAddress,
        businessCity: payload.businessCity,
        businessState: payload.businessState,
        businessCountry: payload.businessCountry,
        serviceArea: payload.serviceArea,
        // Target Audience & Content Preferences (optional - extracted during onboarding)
        targetAudience: payload.targetAudience,
        contentTone: payload.contentTone,
        publishingFrequency: payload.publishingFrequency,
        preferredContentTypes: payload.preferredContentTypes || [],
      },
    });

    const keywords = await prisma.keywords.createMany({
      data: payload.keywords.map((data) => ({
        keyword: data.keyword,
        keywordType: data.keywordType,
        businessId: business.id,
      })),
    });

    const competitiveAdvantage = await prisma.competitiveAdvantage.create({
      data: {
        businessId: business.id,
        advantage: payload.advantage,
      },
    });

    // Competitor
    const competitor = await prisma.competitors.createMany({
      data: payload.competitors.map((data) => ({
        name: data.name,
        url: data.url,
        businessId: business.id,
      })),
    });

    //current Ranking

    const currentRanking = await prisma.currentRanking.create({
      data: {
        ranking: payload.ranking,
        website: payload.website,
        businessId: business.id,
      },
    });

    await upsertBusinessProfile(
      business.id,
      {
        businessDescription: payload.businessDescription,
        businessType: payload.businessType,
        advantage: payload.advantage,
        keywords: payload.keywords,
        userId: payload.userId,
        websiteURL: payload.websiteURL,
        competitors: payload.competitors,
      },
      payload.businessName
    );

    // 🆕 NEW: Save complete website analysis structure
    if (websiteAnalysisData) {
      try {
        await saveWebsiteAnalysis(websiteAnalysisData, business.id);
      } catch (error) {
        console.error(
          "❌ Failed to save website analysis (continuing anyway):",
          error
        );
        // Don't fail the entire onboarding if website analysis save fails
      }
    }

    // 🆕 NEW: Create BrandAnalysis if designInfo is provided
    if (payload.designInfo) {
      try {
        const designData = extractDesignInfoFromPayload(payload.designInfo);

        await prisma.brandAnalysis.create({
          data: {
            businessId: business.id,
            ...designData,
            lastAnalyzed: new Date(),
            analysisVersion: "3.0",
          },
        });
        console.log(
          `✅ Brand analysis saved for business ${business.id} with all design data`
        );
      } catch (error) {
        console.error("❌ Failed to save brand analysis:", error);
        // Don't fail the entire onboarding if brand analysis fails
      }
    }

    // 🆕 NEW: Trigger background brand analysis (non-blocking) - This is now redundant if BrandAnalysis is created above
    try {
      await inngest.send({
        name: "brand/analyze",
        data: {
          businessId: business.id,
          websiteUrl: payload.websiteURL,
          userId: payload.userId,
        },
      });
      console.log(`✅ Brand analysis triggered for business ${business.id}`);
    } catch (error) {
      console.error("❌ Failed to trigger brand analysis:", error);
      // Don't fail the onboarding if brand analysis fails
    }

    return sendLegacySuccess(
      res,
      {
        business,
        keywords,
        competitiveAdvantage,
        competitor,
        currentRanking,
        brandAnalysis: {
          status: "processing",
          message: "Brand analysis started in background",
        },
      },
      "Your account setup has been completed. Brand analysis is running in the background."
    );
  } catch (error) {
    console.log(error);

    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to setup business", 500, error);
  }
}

export async function getBusinessInfo(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_BUSINESS_INFO.parse(body);

    const businessInfo = await prisma.business.findUnique({
      where: {
        userId: payload.userId,
      },
      include: {
        competitiors: true,
        competitiveAdvantage: true,
        currentRanking: true,
        keywords: true,
        BrandAnalysis: true,
        websiteAnalysis: {
          include: {
            brandIdentity: {
              include: {
                logos: true,
              },
            },
            design: {
              include: {
                colors: true,
                fonts: true,
              },
            },
            techStack: true,
            coreServices: true,
            recognition: true,
            seo: true,
            sitemap: true,
            contactInfo: {
              include: {
                locations: true,
              },
            },
            socialMedia: true,
            navigation: true,
          },
        },
        User: {
          select: {
            username: true,
            email: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!businessInfo) {
      return sendError(res, "Business information not found", 404);
    }

    if (businessInfo.websiteAnalysis) {
      if (businessInfo.websiteAnalysis.design) {
        console.log(
          "  - Design Colors Count:",
          businessInfo.websiteAnalysis.design.colors?.length || 0
        );
        console.log(
          "  - Design Fonts Count:",
          businessInfo.websiteAnalysis.design.fonts?.length || 0
        );
      }

      if (businessInfo.websiteAnalysis.brandIdentity) {
        console.log(
          "  - Brand Logos Count:",
          businessInfo.websiteAnalysis.brandIdentity.logos?.length || 0
        );
      }

      if (businessInfo.websiteAnalysis.seo) {
        console.log(
          "  - Target Keywords Count:",
          businessInfo.websiteAnalysis.seo.targetKeywords?.length || 0
        );
      }
    }

    // 🆕 NEW: Return structured response with all data clearly visible
    return sendSuccess(
      res,
      {
        businessInfo: {
          // Basic business info
          id: businessInfo.id,
          businessName: businessInfo.businessName,
          businessType: businessInfo.businessType,
          businessDescription: businessInfo.businessDescription,
          businessWebsiteUrl: businessInfo.businessWebsiteUrl,

          // Geographic & Preferences
          geographic: {
            address: businessInfo.businessAddress,
            city: businessInfo.businessCity,
            state: businessInfo.businessState,
            country: businessInfo.businessCountry,
            serviceArea: businessInfo.serviceArea,
          },
          preferences: {
            targetAudience: businessInfo.targetAudience,
            contentTone: businessInfo.contentTone,
            publishingFrequency: businessInfo.publishingFrequency,
            preferredContentTypes: businessInfo.preferredContentTypes,
          },

          // Related data
          keywords: businessInfo.keywords,
          competitors: businessInfo.competitiors,
          competitiveAdvantages: businessInfo.competitiveAdvantage,
          currentRankings: businessInfo.currentRanking,
          brandAnalysis: businessInfo.BrandAnalysis,

          // 🆕 Complete Website Analysis Structure
          websiteAnalysis: businessInfo.websiteAnalysis
            ? {
                id: businessInfo.websiteAnalysis.id,
                scrapedUrl: businessInfo.websiteAnalysis.scrapedUrl,
                domain: businessInfo.websiteAnalysis.domain,
                userId: businessInfo.websiteAnalysis.userId,
                createdAt: businessInfo.websiteAnalysis.createdAt,
                updatedAt: businessInfo.websiteAnalysis.updatedAt,

                brandIdentity: businessInfo.websiteAnalysis.brandIdentity,
                design: businessInfo.websiteAnalysis.design,
                techStack: businessInfo.websiteAnalysis.techStack,
                coreServices: businessInfo.websiteAnalysis.coreServices,
                recognition: businessInfo.websiteAnalysis.recognition,
                seo: businessInfo.websiteAnalysis.seo,
                sitemap: businessInfo.websiteAnalysis.sitemap,
                contactInfo: businessInfo.websiteAnalysis.contactInfo,
                socialMedia: businessInfo.websiteAnalysis.socialMedia,
                navigation: businessInfo.websiteAnalysis.navigation,
              }
            : null,

          // User info
          user: businessInfo.User,

          // Timestamps
          createdAt: businessInfo.createdAt,
          updatedAt: businessInfo.updatedAt,
        },

        // Summary for quick reference
        summary: {
          hasWebsiteAnalysis: !!businessInfo.websiteAnalysis,
          hasBrandAnalysis: !!businessInfo.BrandAnalysis,
          keywordsCount: businessInfo.keywords.length,
          competitorsCount: businessInfo.competitiors.length,
          websiteAnalysisDataPoints: businessInfo.websiteAnalysis
            ? {
                hasBrandIdentity: !!businessInfo.websiteAnalysis.brandIdentity,
                hasDesign: !!businessInfo.websiteAnalysis.design,
                hasTechStack: !!businessInfo.websiteAnalysis.techStack,
                hasCoreServices: !!businessInfo.websiteAnalysis.coreServices,
                hasSEO: !!businessInfo.websiteAnalysis.seo,
                socialMediaCount:
                  businessInfo.websiteAnalysis.socialMedia?.length || 0,
                navigationCount:
                  businessInfo.websiteAnalysis.navigation?.length || 0,
              }
            : null,
        },
      },
      "Business information retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(
      res,
      "Failed to retrieve business information",
      500,
      error
    );
  }
}

export async function getSitemapUrl(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_SITEMAP_URL.parse(body);

    let sitemapUrlToUse = payload.websiteUrl;
    let discoveredSitemapUrl: string | null = null;

    try {
      discoveredSitemapUrl = await discoverSitemapUrl(payload.websiteUrl);
      if (discoveredSitemapUrl) {
        sitemapUrlToUse = discoveredSitemapUrl;
        console.log(`✅ Auto-discovered sitemap: ${discoveredSitemapUrl}`);
      }
    } catch (discoverError) {
      console.log("Could not auto-discover sitemap, using provided URL:", discoverError);
    }

    const sitemapUrls = await fetchSitemapUrls(sitemapUrlToUse);

    if (!sitemapUrls || sitemapUrls.length === 0) {
      console.log("No URLs found in sitemap");
    }

    const businessId = await prisma.business.findUnique({
      where: {
        userId: payload.userId,
      },
    });

    if (!businessId) {
      return sendError(res, "Business not found", 404);
    }

    const result = await prisma.sitemapUrls.upsert({
      where: { userId: payload.userId },
      update: {
        urls: sitemapUrls || [],
        businessId: businessId.id,
      },
      create: {
        urls: sitemapUrls || [],
        businessId: businessId.id,
        userId: payload.userId,
      },
    });

    if (sitemapUrls && sitemapUrls.length > 0) {
      upsertSitemapUrls(businessId.id, payload.userId, sitemapUrls).catch(
        console.error
      );
    }

    return sendSuccess(
      res,
      {
        sitemap: result,
        discoveredSitemapUrl: discoveredSitemapUrl,
        totalUrls: sitemapUrls?.length || 0,
      },
      discoveredSitemapUrl
        ? "Sitemap auto-discovered and processed successfully"
        : "Sitemap URLs processed successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to process sitemap URLs", 500, error);
  }
}

export async function getBrandAnalysisStatus(req: Request, res: Response) {
  try {
    const body = req.body;
    const { userId } = body;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const business = await prisma.business.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    const brandAnalysis = await prisma.brandAnalysis.findUnique({
      where: { businessId: business.id },
      select: {
        id: true,
        primaryColors: true,
        secondaryColors: true,
        fontFamily: true,
        logoUrl: true,
        logoAltText: true,
        faviconUrl: true,
        lastAnalyzed: true,
        analysisVersion: true,
      },
    });

    if (!brandAnalysis) {
      return sendLegacySuccess(
        res,
        {
          status: "idle",
          message: "Brand analysis not yet performed",
        },
        "Brand analysis status"
      );
    }

    return sendLegacySuccess(
      res,
      {
        status: "completed",
        brandData: brandAnalysis,
        message: "Brand analysis completed successfully",
      },
      "Brand analysis status"
    );
  } catch (error) {
    console.error("Error getting brand analysis status:", error);
    return sendError(res, "Failed to get brand analysis status", 500, error);
  }
}

export async function triggerBrandAnalysis(req: Request, res: Response) {
  try {
    const body = req.body;
    const { userId } = body;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const business = await prisma.business.findUnique({
      where: { userId },
      select: {
        id: true,
        businessWebsiteUrl: true,
        BrandAnalysis: true,
      },
    });

    if (!business) {
      return sendError(
        res,
        "Business not found. Please complete onboarding first.",
        404
      );
    }

    if (!business.businessWebsiteUrl) {
      return sendError(res, "Business website URL not found", 400);
    }

    if (business.BrandAnalysis) {
      await prisma.brandAnalysis.delete({
        where: { businessId: business.id },
      });
      console.log(
        `🗑️ Deleted existing brand analysis for business ${business.id}`
      );
    }

    await inngest.send({
      name: "brand/analyze",
      data: {
        businessId: business.id,
        websiteUrl: business.businessWebsiteUrl,
        userId: userId,
      },
    });

    console.log(
      `✅ Brand analysis triggered manually for business ${business.id}`
    );

    return sendLegacySuccess(
      res,
      {
        status: "processing",
        message: "Brand analysis started. This may take a few moments.",
        businessId: business.id,
      },
      "Brand analysis triggered successfully"
    );
  } catch (error) {
    console.error("Error triggering brand analysis:", error);
    return sendError(res, "Failed to trigger brand analysis", 500, error);
  }
}

export async function getBlogImages(req: Request, res: Response) {
  try {
    const body = req.body;
    const userId = body.userId;

    if (!userId) {
      return sendError(res, "UserId is required", 400);
    }

    const business = await prisma.business.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    const images = await prisma.blogImage.findMany({
      where: { businessId: business.id },
      orderBy: [
        { isSelected: "desc" },
        { imageType: "asc" },
        { extractedAt: "desc" },
      ],
    });

    return sendSuccess(res, { images }, "Blog images retrieved successfully");
  } catch (error) {
    console.error("Error fetching blog images:", error);
    return sendError(res, "Failed to fetch blog images", 500, error);
  }
}

export async function updateBlogImageSelection(req: Request, res: Response) {
  try {
    const body = req.body;
    const { imageId, isSelected, userId } = body;

    if (!imageId || typeof isSelected !== "boolean" || !userId) {
      return sendError(res, "imageId, isSelected, and userId are required", 400);
    }

    const business = await prisma.business.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    const image = await prisma.blogImage.update({
      where: { id: imageId },
      data: { isSelected },
    });

    if (isSelected) {
      await prisma.blogImage.updateMany({
        where: {
          businessId: business.id,
          id: { not: imageId },
        },
        data: { isSelected: false },
      });
    }

    return sendSuccess(res, { image }, "Blog image selection updated successfully");
  } catch (error) {
    console.error("Error updating blog image selection:", error);
    return sendError(res, "Failed to update blog image selection", 500, error);
  }
}

export async function uploadBlogImage(req: Request, res: Response) {
  try {
    const { userId } = req.body;
    const file = req.file as Express.Multer.File;

    if (!file) {
      return sendError(res, "No image file provided", 400);
    }

    if (!userId) {
      return sendError(res, "UserId is required", 400);
    }

    const business = await prisma.business.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // Upload to Cloudinary
    const { uploadImageBuffer } = await import("../lib/cloudinary");
    const imageUrl = await uploadImageBuffer(
      file.buffer,
      file.mimetype,
      "blog-images"
    );

    const blogImage = await prisma.blogImage.create({
      data: {
        businessId: business.id,
        imageUrl,
        imageAlt: file.originalname,
        source: "manual",
        uploadedBy: userId,
        imageType: "reference",
      },
    });

    return sendSuccess(res, { image: blogImage }, "Image uploaded successfully");
  } catch (error) {
    console.error("Error uploading blog image:", error);
    return sendError(res, "Failed to upload image", 500, error);
  }
}

export async function triggerBlogImageExtraction(req: Request, res: Response) {
  try {
    const { userId } = req.body;

    if (!userId) {
      return sendError(res, "UserId is required", 400);
    }

    const business = await prisma.business.findUnique({
      where: { userId },
      select: { id: true, businessWebsiteUrl: true },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // Trigger background task
    await inngest.send({
      name: "blog-images/extract",
      data: {
        businessId: business.id,
        userId,
        websiteUrl: business.businessWebsiteUrl,
        useSitemap: true,
      },
    });

    return sendSuccess(
      res,
      { status: "processing" },
      "Blog image extraction started"
    );
  } catch (error) {
    console.error("Error triggering blog image extraction:", error);
    return sendError(res, "Failed to trigger extraction", 500, error);
  }
}
