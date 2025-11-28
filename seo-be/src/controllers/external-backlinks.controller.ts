import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { inngest } from "../inngest/client";
import { ExternalBacklinksService } from "../services/external-backlinks.service";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import {
  GET_BACKLINKS,
  SYNC_BACKLINKS,
  GET_REFERRING_DOMAINS,
  GET_ANCHOR_TEXTS,
} from "../validators/external-backlinks.validation";
import { getDatabaseUserId } from "../utils/user.utils";

const backlinksService = new ExternalBacklinksService();

/**
 * GET /api/v1/external-backlinks/:userId/summary
 * Get backlink summary for user's business
 */
export async function getBacklinkSummary(req: Request, res: Response) {
  try {
    const { userId } = req.params;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Get user's business
    const business = await prisma.business.findUnique({
      where: { userId: databaseUserId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // Get or create summary
    let summary = await prisma.externalBacklinkSummary.findUnique({
      where: { businessId: business.id },
    });

    if (!summary) {
      // Create empty summary
      summary = await prisma.externalBacklinkSummary.create({
        data: {
          businessId: business.id,
        },
      });
    }

    return sendSuccess(res, { summary }, "Backlink summary retrieved");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    return sendError(res, "Failed to retrieve backlink summary", 500, error);
  }
}

/**
 * GET /api/v1/external-backlinks/:userId/backlinks
 * Get all backlinks with filters
 */
export async function getBacklinks(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const query = req.query;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Get user's business
    const business = await prisma.business.findUnique({
      where: { userId: databaseUserId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // Parse query parameters
    const filters = query.filters
      ? JSON.parse(query.filters as string)
      : undefined;
    const pagination = query.pagination
      ? JSON.parse(query.pagination as string)
      : { page: 1, limit: 20 };
    const sortBy = (query.sortBy as string) || "lastSeen";
    const sortOrder = (query.sortOrder as "asc" | "desc") || "desc";

    // Build where clause
    const where: any = {
      businessId: business.id,
    };

    if (filters?.status) {
      where.status = filters.status;
    }
    if (filters?.linkType) {
      where.linkType = filters.linkType;
    }
    if (filters?.minDomainAuthority !== undefined) {
      where.domainAuthority = {
        gte: filters.minDomainAuthority,
      };
    }
    if (filters?.maxSpamScore !== undefined) {
      where.spamScore = {
        lte: filters.maxSpamScore,
      };
    }
    if (filters?.sourceDomain) {
      where.sourceDomain = {
        contains: filters.sourceDomain,
        mode: "insensitive",
      };
    }
    if (filters?.anchorText) {
      where.anchorText = {
        contains: filters.anchorText,
        mode: "insensitive",
      };
    }

    // Build orderBy
    const orderBy: any = {};
    if (sortBy === "domainAuthority") {
      orderBy.domainAuthority = sortOrder;
    } else if (sortBy === "pageAuthority") {
      orderBy.pageAuthority = sortOrder;
    } else if (sortBy === "firstSeen") {
      orderBy.firstSeen = sortOrder;
    } else {
      orderBy.lastSeen = sortOrder;
    }

    // Get total count
    const totalCount = await prisma.externalBacklink.count({ where });

    // Get paginated results
    const skip = (pagination.page - 1) * pagination.limit;
    const backlinks = await prisma.externalBacklink.findMany({
      where,
      orderBy,
      skip,
      take: pagination.limit,
    });

    return sendSuccess(
      res,
      {
        backlinks,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / pagination.limit),
        },
      },
      "Backlinks retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    return sendError(res, "Failed to retrieve backlinks", 500, error);
  }
}

/**
 * GET /api/v1/external-backlinks/:userId/referring-domains
 * Get referring domains
 */
export async function getReferringDomains(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const limit = req.query.limit
      ? parseInt(req.query.limit as string)
      : 20;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Get user's business
    const business = await prisma.business.findUnique({
      where: { userId: databaseUserId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    const domains = await prisma.externalReferringDomain.findMany({
      where: { businessId: business.id },
      orderBy: { totalBacklinks: "desc" },
      take: limit,
    });

    return sendSuccess(
      res,
      { domains },
      "Referring domains retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    return sendError(res, "Failed to retrieve referring domains", 500, error);
  }
}

/**
 * GET /api/v1/external-backlinks/:userId/anchors
 * Get anchor text distribution
 */
export async function getAnchorTexts(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const limit = req.query.limit
      ? parseInt(req.query.limit as string)
      : 20;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Get user's business
    const business = await prisma.business.findUnique({
      where: { userId: databaseUserId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    const anchors = await prisma.externalBacklinkAnchor.findMany({
      where: { businessId: business.id },
      orderBy: { occurrenceCount: "desc" },
      take: limit,
    });

    return sendSuccess(
      res,
      { anchors },
      "Anchor texts retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    return sendError(res, "Failed to retrieve anchor texts", 500, error);
  }
}

/**
 * POST /api/v1/external-backlinks/:userId/sync
 * Trigger manual sync
 */
export async function syncBacklinks(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const body = req.body;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Get user's business
    const business = await prisma.business.findUnique({
      where: { userId: databaseUserId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // Trigger Inngest event for async sync
    await inngest.send({
      name: "backlinks/manual-sync",
      data: {
        businessId: business.id,
        targetDomain: body.targetDomain || business.businessWebsiteUrl,
      },
    });

    return sendSuccess(
      res,
      { message: "Backlink sync started" },
      "Backlink sync initiated successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    return sendError(res, "Failed to sync backlinks", 500, error);
  }
}

/**
 * GET /api/v1/external-backlinks/:userId/stats
 * Get comprehensive statistics
 */
export async function getBacklinkStats(req: Request, res: Response) {
  try {
    const { userId } = req.params;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const databaseUserId = await getDatabaseUserId(userId);
    if (!databaseUserId) {
      return sendError(res, "User not found", 404);
    }

    // Get user's business
    const business = await prisma.business.findUnique({
      where: { userId: databaseUserId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // Get summary
    const summary = await prisma.externalBacklinkSummary.findUnique({
      where: { businessId: business.id },
    });

    // Get counts by status
    const [activeCount, lostCount, newCount, reviewedCount] =
      await Promise.all([
        prisma.externalBacklink.count({
          where: { businessId: business.id, status: "active" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: business.id, status: "lost" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: business.id, status: "new" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: business.id, status: "reviewed" },
        }),
      ]);

    // Get counts by link type
    const [dofollowCount, nofollowCount, sponsoredCount, ugcCount] =
      await Promise.all([
        prisma.externalBacklink.count({
          where: { businessId: business.id, linkType: "dofollow" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: business.id, linkType: "nofollow" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: business.id, linkType: "sponsored" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: business.id, linkType: "ugc" },
        }),
      ]);

    const stats = {
      summary: summary || {
        totalBacklinks: 0,
        totalReferringDomains: 0,
        averageDomainAuthority: null,
        averagePageAuthority: null,
        growthRate: null,
      },
      statusCounts: {
        active: activeCount,
        lost: lostCount,
        new: newCount,
        reviewed: reviewedCount,
      },
      linkTypeCounts: {
        dofollow: dofollowCount,
        nofollow: nofollowCount,
        sponsored: sponsoredCount,
        ugc: ugcCount,
      },
    };

    return sendSuccess(res, { stats }, "Statistics retrieved successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }
    return sendError(res, "Failed to retrieve statistics", 500, error);
  }
}

