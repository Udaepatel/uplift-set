import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { inngest } from "../inngest/client";
import {
  generateMissingKeywordLLM,
  generateSingleMissingKeywordLLM,
} from "../llm/keywords/generate-missing-keywords";
import { KeywordTrackingService } from "../services/keyword-tracking.service";
import {
  handleValidationError,
  sendError,
  sendLegacySuccess,
  sendSuccess,
} from "../utils/response.utils";
import {
  ADD_KEYWORD_INSTRUCTIONS,
  DELETE_KEYWORD,
  GENERATE_KEYWORD_VALIDATION,
  GENERATE_MISSING_KEYWORD,
  GENERATE_SINGLE_MISSING_KEYWORD,
  GET_KEYWORD,
  KEYWORD_ALL,
  KEYWORD_DATA_FOR_DB,
} from "../validators/keyword.validation";

export async function keywordGenerator(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = KEYWORD_ALL.parse(body);

    const businessInfo = await prisma.business.findUnique({
      where: {
        id: payload.businessId,
      },
      include: {
        competitiors: true,
        competitiveAdvantage: true,
        keywords: true,
        currentRanking: true,
      },
    });

    if (!businessInfo) {
      return sendError(res, "Business not found", 404);
    }

    return sendLegacySuccess(
      res,
      { businessInfo },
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

export async function uploadKeywordPlan(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = KEYWORD_DATA_FOR_DB.parse(body);

    // 🆕 FIX: Check for existing keywords with same publishDate to prevent duplicates
    const publishDates = payload.data.map((item) => item.publishDate);
    const existingKeywords = await prisma.plan.findMany({
      where: {
        userId: payload.data[0]?.userId,
        publishDate: {
          in: publishDates,
        },
        deletedAt: null, // Only check non-deleted keywords
      },
      select: {
        publishDate: true,
      },
    });

    const existingDates = new Set(existingKeywords.map((kw) => kw.publishDate));

    // Filter out keywords with duplicate dates
    const keywordsToCreate = payload.data
      .filter((item) => {
        if (existingDates.has(item.publishDate)) {
          console.warn(
            `⚠️ Skipping keyword "${item.keyword}" - date ${item.publishDate} already exists`
          );
          return false;
        }
        return true;
      })
      .map((item) => ({
        keyword: item.keyword,
        publishDate: item.publishDate,
        publishTime: item.publishTime,
        keywordDiffculty: item.keywordDiffculty,
        keywordSearchVolume: item.keywordSearchVolume,
        userId: item.userId,
        keywordCategory: item.keywordCategory || null,
        keywordIntent: item.keywordIntent || null,
        // 🆕 NEW: DataForSEO fields
        keywordCpc: item.keywordCpc ?? null,
        keywordCompetition: item.keywordCompetition ?? null,
        keywordTrend: item.keywordTrend
          ? (JSON.parse(item.keywordTrend) as any)
          : null,
        keywordMonthlySearches: item.keywordMonthlySearches ?? null,
        keywordClicks: item.keywordClicks ?? null,
        keywordImpressions: item.keywordImpressions ?? null,
        keywordCTR: item.keywordCTR ?? null,
        keywordLowTopOfPageBid: item.keywordLowTopOfPageBid ?? null,
        keywordHighTopOfPageBid: item.keywordHighTopOfPageBid ?? null,
        keywordDataUpdatedAt: item.keywordDataUpdatedAt
          ? new Date(item.keywordDataUpdatedAt)
          : null,
      }));

    if (keywordsToCreate.length === 0) {
      return sendSuccess(
        res,
        {
          count: 0,
          message: "All keywords were skipped due to duplicate dates",
        },
        "No new keywords to create - all dates already exist",
        200
      );
    }

    // 🆕 FIX: Use transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      return await tx.plan.createMany({
        data: keywordsToCreate,
        skipDuplicates: true,
      });
    });

    return sendSuccess(
      res,
      {
        count: result.count,
        message: "Keyword plan uploaded successfully with DataForSEO data!",
      },
      "Keyword plan uploaded successfully!",
      201
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error uploading keyword plan:", error);
    return sendError(res, "Failed to upload keyword plan", 500, error);
  }
}

export async function getKeywords(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_KEYWORD.parse(body);

    const keywords = await prisma.plan.findMany({
      where: {
        userId: payload.userId,
        deletedAt: null,
      },
    });

    return sendLegacySuccess(
      res,
      { keywords: keywords },
      "Keywords retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error retrieving keywords:", error);
    return sendError(res, "Failed to retrieve keywords", 500, error);
  }
}

export async function generateNewKeywords(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GENERATE_KEYWORD_VALIDATION.parse(body);

    // 🆕 FIX: Check if user's keyword generation is already in progress (including "pending")
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { keywordGenerationStatus: true },
    });

    // Prevent starting if already pending or processing
    if (
      user?.keywordGenerationStatus === "processing" ||
      user?.keywordGenerationStatus === "pending"
    ) {
      return sendSuccess(
        res,
        {
          status: "already_processing",
          currentStatus: user.keywordGenerationStatus,
        },
        `Keyword generation is already ${user.keywordGenerationStatus}`
      );
    }

    // 🆕 NEW: Mark user's keyword generation as pending
    await prisma.user.update({
      where: { id: payload.userId },
      data: {
        keywordGenerationStatus: "pending",
        keywordGenerationStartedAt: null,
        keywordGenerationCompletedAt: null,
      },
    });

    await inngest.send({
      name: "keywords/generate",
      data: {
        userId: payload.userId,
      },
    });

    return sendSuccess(
      res,
      { status: "processing" },
      "Keyword generation started in background"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error starting keyword generation:", error);
    return sendError(res, "Failed to start keyword generation", 500, error);
  }
}

export async function deleteKeyword(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = DELETE_KEYWORD.parse(body);

    const keyword = await prisma.plan.findUnique({
      where: {
        id: payload.id,
      },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!keyword) {
      return sendError(res, "Keyword not found", 404);
    }

    if (keyword.deletedAt) {
      return sendError(res, "Keyword is already deleted", 400);
    }

    const deletedKeyword = await prisma.plan.update({
      where: {
        id: payload.id,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    const message = deletedKeyword.blogId
      ? "Keyword deleted successfully. The associated blog remains available."
      : "Keyword deleted successfully";

    return sendLegacySuccess(
      res,
      {
        deletedKeyword,
        hasBlog: !!deletedKeyword.blogId,
        blogId: deletedKeyword.blogId,
      },
      message
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error deleting keyword:", error);
    return sendError(res, "Failed to delete keyword", 500, error);
  }
}

export async function getDeletedKeywords(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_KEYWORD.parse(body);

    const keywords = await prisma.plan.findMany({
      where: {
        userId: payload.userId,
        deletedAt: {
          not: null,
        },
      },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: {
        deletedAt: "desc",
      },
    });

    return sendLegacySuccess(
      res,
      { keywords: keywords },
      "Deleted keywords retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error retrieving deleted keywords:", error);
    return sendError(res, "Failed to retrieve deleted keywords", 500, error);
  }
}

export async function restoreKeyword(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = DELETE_KEYWORD.parse(body);

    const keyword = await prisma.plan.findUnique({
      where: {
        id: payload.id,
      },
    });

    if (!keyword) {
      return sendError(res, "Keyword not found", 404);
    }

    if (!keyword.deletedAt) {
      return sendError(res, "Keyword is not deleted", 400);
    }

    const restoredKeyword = await prisma.plan.update({
      where: {
        id: payload.id,
      },
      data: {
        deletedAt: null,
      },
    });

    return sendLegacySuccess(
      res,
      { restoredKeyword },
      "Keyword restored successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error restoring keyword:", error);
    return sendError(res, "Failed to restore keyword", 500, error);
  }
}

export async function missingKeywordGenerator(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GENERATE_MISSING_KEYWORD.parse(body);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deletedKeywords = await prisma.plan.findMany({
      where: {
        userId: payload.userId,
        deletedAt: {
          not: null,
        },
      },
      orderBy: {
        publishDate: "asc",
      },
    });

    if (deletedKeywords.length === 0) {
      return sendLegacySuccess(
        res,
        { result: "No deleted keywords found" },
        "No deleted keywords to replace"
      );
    }

    const futureDeletedKeywords = deletedKeywords.filter((kw) => {
      if (!kw.publishDate) return false;
      const publishDate = new Date(kw.publishDate);
      publishDate.setHours(0, 0, 0, 0);
      return publishDate >= today;
    });

    if (futureDeletedKeywords.length === 0) {
      return sendLegacySuccess(
        res,
        { result: "No deleted keywords with future dates found" },
        "All deleted keywords have past dates. No replacements needed."
      );
    }

    console.log(
      `🔄 Generating ${futureDeletedKeywords.length} replacement keywords for deleted keywords with future dates`
    );

    const response = await generateMissingKeywordLLM(
      JSON.stringify(futureDeletedKeywords),
      payload.userId
    );

    return sendLegacySuccess(
      res,
      {
        result: response,
        replacedCount: futureDeletedKeywords.length,
      },
      `Successfully generated ${futureDeletedKeywords.length} replacement keyword(s)`
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error generating missing keywords:", error);
    return sendError(res, "Failed to generate missing keywords", 500, error);
  }
}

export async function addKeywordInstruction(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = ADD_KEYWORD_INSTRUCTIONS.parse(body);

    const updatedKeyword = await prisma.plan.update({
      where: {
        id: payload.keywordId,
      },
      data: {
        keywordInstructions: payload.keywordInstruction,
      },
    });

    return sendLegacySuccess(
      res,
      { result: updatedKeyword },
      "Keyword instruction added successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to add keyword instruction", 500, error);
  }
}

export async function generateSingleMissingKeyword(
  req: Request,
  res: Response
) {
  try {
    const body = req.body;
    const payload = GENERATE_SINGLE_MISSING_KEYWORD.parse(body);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const publishDate = new Date(payload.publishDate);
    publishDate.setHours(0, 0, 0, 0);

    if (publishDate < today) {
      return sendError(
        res,
        "Cannot generate replacement keyword for a past date",
        400
      );
    }

    const deletedKeyword = await prisma.plan.findFirst({
      where: {
        userId: payload.userId,
        publishDate: payload.publishDate,
        publishTime: payload.publishTime,
        deletedAt: {
          not: null,
        },
      },
    });

    if (!deletedKeyword) {
      return sendError(
        res,
        "No deleted keyword found for the specified date and time",
        404
      );
    }

    const existingKeyword = await prisma.plan.findFirst({
      where: {
        userId: payload.userId,
        publishDate: payload.publishDate,
        publishTime: payload.publishTime,
        deletedAt: null,
      },
    });

    if (existingKeyword) {
      return sendError(
        res,
        "A keyword already exists for this date and time",
        400
      );
    }

    console.log(
      `🔄 Generating single replacement keyword for ${payload.publishDate} ${payload.publishTime} with user instructions`
    );

    const response = await generateSingleMissingKeywordLLM(
      JSON.stringify(deletedKeyword),
      payload.publishDate,
      payload.publishTime,
      payload.userId,
      payload.instructions
    );

    return sendLegacySuccess(
      res,
      { result: response },
      "Replacement keyword generated successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error generating single missing keyword:", error);
    return sendError(res, "Failed to generate replacement keyword", 500, error);
  }
}

// New keyword tracking functions

export async function getKeywordAnalytics(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_KEYWORD.parse(body);

    const analytics = await KeywordTrackingService.getKeywordAnalytics(
      payload.userId
    );

    return sendSuccess(
      res,
      { analytics },
      "Keyword analytics retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error getting keyword analytics:", error);
    return sendError(res, "Failed to get keyword analytics", 500, error);
  }
}

export async function getUnusedKeywords(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_KEYWORD.parse(body);

    const keywords = await KeywordTrackingService.getUnusedKeywords(
      payload.userId
    );

    return sendSuccess(
      res,
      { keywords },
      "Unused keywords retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error getting unused keywords:", error);
    return sendError(res, "Failed to get unused keywords", 500, error);
  }
}

export async function getUsedKeywords(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_KEYWORD.parse(body);

    const keywords = await KeywordTrackingService.getUsedKeywords(
      payload.userId
    );

    return sendSuccess(
      res,
      { keywords },
      "Used keywords retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error getting used keywords:", error);
    return sendError(res, "Failed to get used keywords", 500, error);
  }
}

export async function checkKeywordSimilarity(req: Request, res: Response) {
  try {
    const body = req.body;
    const { keyword, userId, threshold = 0.7 } = body;

    if (!keyword || !userId) {
      return sendError(res, "Keyword and userId are required", 400);
    }

    const isSimilar = await KeywordTrackingService.checkKeywordSimilarity(
      keyword,
      userId,
      threshold
    );

    return sendSuccess(
      res,
      { isSimilar, keyword, threshold },
      "Keyword similarity check completed"
    );
  } catch (error) {
    console.error("Error checking keyword similarity:", error);
    return sendError(res, "Failed to check keyword similarity", 500, error);
  }
}

// 🆕 NEW: Get user's keyword generation status
export async function getKeywordGenerationStatus(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_KEYWORD.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        keywordGenerationStatus: true,
        keywordGenerationStartedAt: true,
        keywordGenerationCompletedAt: true,
      },
    });

    if (!user) {
      return sendError(res, "User not found", 404);
    }

    return sendSuccess(
      res,
      {
        overallStatus: user.keywordGenerationStatus,
        startedAt: user.keywordGenerationStartedAt,
        completedAt: user.keywordGenerationCompletedAt,
      },
      "Keyword generation status retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error getting keyword generation status:", error);
    return sendError(
      res,
      "Failed to get keyword generation status",
      500,
      error
    );
  }
}
