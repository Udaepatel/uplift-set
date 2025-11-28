"use server";

import { prisma } from "@/config/db.config";

/**
 * Helper: Get database User ID from Clerk ID
 */
async function getDatabaseUserId(clerkId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: {
      clerkId: clerkId,
    },
    select: {
      id: true,
    },
  });
  return user?.id || null;
}

/**
 * Get database User ID and Business ID from Clerk ID
 */
async function getBusinessIdFromClerkId(clerkId: string): Promise<{
  databaseUserId: string;
  businessId: string;
} | null> {
  const databaseUserId = await getDatabaseUserId(clerkId);
  if (!databaseUserId) {
    return null;
  }

  const business = await prisma.business.findUnique({
    where: { userId: databaseUserId },
    select: { id: true },
  });

  if (!business) {
    return null;
  }

  return {
    databaseUserId,
    businessId: business.id,
  };
}

export interface ExternalBacklinkSummary {
  id: string;
  businessId: string;
  totalBacklinks: number;
  totalReferringDomains: number;
  totalReferringIps: number;
  dofollowBacklinks: number;
  nofollowBacklinks: number;
  sponsoredBacklinks: number;
  ugcBacklinks: number;
  averageDomainAuthority: number | null;
  averagePageAuthority: number | null;
  averageSpamScore: number | null;
  averageTrustScore: number | null;
  newBacklinksThisMonth: number;
  lostBacklinksThisMonth: number;
  growthRate: number | null;
  lastSyncedAt: Date | null;
  syncStatus: string;
  syncError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExternalBacklink {
  id: string;
  businessId: string;
  targetUrl: string;
  targetDomain: string;
  sourceUrl: string;
  sourceDomain: string;
  sourceDomainRank: number | null;
  sourceDomainType: string | null;
  anchorText: string | null;
  anchorType: string | null;
  linkType: string | null;
  linkPosition: string | null;
  domainAuthority: number | null;
  pageAuthority: number | null;
  spamScore: number | null;
  trustScore: number | null;
  citationFlow: number | null;
  trustFlow: number | null;
  backlinkId: string | null;
  firstSeen: Date | null;
  lastSeen: Date | null;
  lostAt: Date | null;
  isLost: boolean;
  status: string;
  isReviewed: boolean;
  reviewNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastSyncedAt: Date | null;
}

export interface ExternalReferringDomain {
  id: string;
  businessId: string;
  domain: string;
  domainAuthority: number | null;
  domainRank: number | null;
  domainType: string | null;
  totalBacklinks: number;
  dofollowBacklinks: number;
  nofollowBacklinks: number;
  spamScore: number | null;
  trustScore: number | null;
  citationFlow: number | null;
  trustFlow: number | null;
  firstSeen: Date | null;
  lastSeen: Date | null;
  domainId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExternalBacklinkAnchor {
  id: string;
  businessId: string;
  anchorText: string;
  anchorType: string | null;
  occurrenceCount: number;
  referringDomainsCount: number;
  averageDomainAuthority: number | null;
  averagePageAuthority: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BacklinkFilters {
  status?: "active" | "lost" | "new" | "reviewed";
  linkType?: "dofollow" | "nofollow" | "sponsored" | "ugc";
  minDomainAuthority?: number;
  maxSpamScore?: number;
  sourceDomain?: string;
  anchorText?: string;
}

export interface BacklinkPagination {
  page: number;
  limit: number;
}

/**
 * Get backlink summary for user's business
 */
export async function getExternalBacklinkSummary(clerkId: string) {
  try {
    if (!clerkId) {
      throw new Error("User not authenticated");
    }

    const businessData = await getBusinessIdFromClerkId(clerkId);
    if (!businessData) {
      throw new Error("Business not found");
    }

    const summary = await prisma.externalBacklinkSummary.findUnique({
      where: { businessId: businessData.businessId },
    });

    if (!summary) {
      // Create empty summary if it doesn't exist
      const newSummary = await prisma.externalBacklinkSummary.create({
        data: {
          businessId: businessData.businessId,
        },
      });
      return {
        success: true,
        summary: newSummary,
      };
    }

    return {
      success: true,
      summary,
    };
  } catch (error: any) {
    console.error("Error fetching backlink summary:", error);
    throw new Error(error.message || "Failed to fetch backlink summary");
  }
}

/**
 * Get backlinks with filters and pagination
 */
export async function getExternalBacklinks(
  clerkId: string,
  filters?: BacklinkFilters,
  pagination?: BacklinkPagination,
  sortBy?: "domainAuthority" | "pageAuthority" | "firstSeen" | "lastSeen",
  sortOrder?: "asc" | "desc"
) {
  try {
    if (!clerkId) {
      throw new Error("User not authenticated");
    }

    const businessData = await getBusinessIdFromClerkId(clerkId);
    if (!businessData) {
      throw new Error("Business not found");
    }

    const page = pagination?.page || 1;
    const limit = pagination?.limit || 20;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      businessId: businessData.businessId,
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
      orderBy.domainAuthority = sortOrder || "desc";
    } else if (sortBy === "pageAuthority") {
      orderBy.pageAuthority = sortOrder || "desc";
    } else if (sortBy === "firstSeen") {
      orderBy.firstSeen = sortOrder || "desc";
    } else {
      orderBy.lastSeen = sortOrder || "desc";
    }

    // Get total count
    const totalCount = await prisma.externalBacklink.count({ where });

    // Get paginated results
    const backlinks = await prisma.externalBacklink.findMany({
      where,
      orderBy,
      skip,
      take: limit,
    });

    return {
      success: true,
      backlinks,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  } catch (error: any) {
    console.error("Error fetching backlinks:", error);
    throw new Error(error.message || "Failed to fetch backlinks");
  }
}

/**
 * Get referring domains
 */
export async function getExternalReferringDomains(
  clerkId: string,
  limit: number = 20
) {
  try {
    if (!clerkId) {
      throw new Error("User not authenticated");
    }

    const businessData = await getBusinessIdFromClerkId(clerkId);
    if (!businessData) {
      throw new Error("Business not found");
    }

    const domains = await prisma.externalReferringDomain.findMany({
      where: { businessId: businessData.businessId },
      orderBy: { totalBacklinks: "desc" },
      take: limit,
    });

    return {
      success: true,
      domains,
    };
  } catch (error: any) {
    console.error("Error fetching referring domains:", error);
    throw new Error(error.message || "Failed to fetch referring domains");
  }
}

/**
 * Get anchor texts
 */
export async function getExternalAnchorTexts(
  clerkId: string,
  limit: number = 20
) {
  try {
    if (!clerkId) {
      throw new Error("User not authenticated");
    }

    const businessData = await getBusinessIdFromClerkId(clerkId);
    if (!businessData) {
      throw new Error("Business not found");
    }

    const anchors = await prisma.externalBacklinkAnchor.findMany({
      where: { businessId: businessData.businessId },
      orderBy: { occurrenceCount: "desc" },
      take: limit,
    });

    return {
      success: true,
      anchors,
    };
  } catch (error: any) {
    console.error("Error fetching anchor texts:", error);
    throw new Error(error.message || "Failed to fetch anchor texts");
  }
}

/**
 * Get comprehensive statistics
 */
export async function getExternalBacklinkStats(clerkId: string) {
  try {
    if (!clerkId) {
      throw new Error("User not authenticated");
    }

    const businessData = await getBusinessIdFromClerkId(clerkId);
    if (!businessData) {
      throw new Error("Business not found");
    }

    // Get summary
    const summary = await prisma.externalBacklinkSummary.findUnique({
      where: { businessId: businessData.businessId },
    });

    // Get counts by status
    const [activeCount, lostCount, newCount, reviewedCount] =
      await Promise.all([
        prisma.externalBacklink.count({
          where: { businessId: businessData.businessId, status: "active" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: businessData.businessId, status: "lost" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: businessData.businessId, status: "new" },
        }),
        prisma.externalBacklink.count({
          where: { businessId: businessData.businessId, status: "reviewed" },
        }),
      ]);

    // Get counts by link type
    const [dofollowCount, nofollowCount, sponsoredCount, ugcCount] =
      await Promise.all([
        prisma.externalBacklink.count({
          where: {
            businessId: businessData.businessId,
            linkType: "dofollow",
          },
        }),
        prisma.externalBacklink.count({
          where: {
            businessId: businessData.businessId,
            linkType: "nofollow",
          },
        }),
        prisma.externalBacklink.count({
          where: {
            businessId: businessData.businessId,
            linkType: "sponsored",
          },
        }),
        prisma.externalBacklink.count({
          where: { businessId: businessData.businessId, linkType: "ugc" },
        }),
      ]);

    return {
      success: true,
      stats: {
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
      },
    };
  } catch (error: any) {
    console.error("Error fetching backlink stats:", error);
    throw new Error(error.message || "Failed to fetch backlink statistics");
  }
}

/**
 * Trigger manual sync (calls backend API)
 */
export async function syncExternalBacklinks(clerkId: string) {
  try {
    if (!clerkId) {
      throw new Error("User not authenticated");
    }

    const databaseUserId = await getDatabaseUserId(clerkId);
    if (!databaseUserId) {
      throw new Error("User not found");
    }

    const API_BASE_URL =
      process.env.NEXT_PUBLIC_API_BASE_URL || "https://seotoolstaging.site";

    const url = `${API_BASE_URL}/api/v1/external-backlinks/${clerkId}/sync`;
    console.log("🔄 Syncing backlinks via:", url);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });

    // Check if response is OK
    if (!response.ok) {
      // Try to parse as JSON, but handle HTML responses
      let errorMessage = `Sync failed with status ${response.status}`;
      
      try {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.error || errorMessage;
        } else {
          // If it's HTML (like a 404 page), get text instead
          const text = await response.text();
          console.error("❌ Non-JSON error response:", text.substring(0, 200));
          errorMessage = `Backend returned ${response.status} error. Check if backend server is running at ${API_BASE_URL}`;
        }
      } catch (parseError) {
        console.error("❌ Error parsing error response:", parseError);
        errorMessage = `Backend error (${response.status}). Check server logs.`;
      }
      
      throw new Error(errorMessage);
    }

    // Parse successful response
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      const text = await response.text();
      console.error("❌ Non-JSON success response:", text.substring(0, 200));
      throw new Error("Backend returned invalid response format");
    }

    const data = await response.json();

    return {
      success: true,
      message: data.message || "Backlink sync started",
    };
  } catch (error: any) {
    console.error("Error syncing backlinks:", error);
    
    // Provide more helpful error messages
    if (error.message.includes("fetch")) {
      throw new Error(`Cannot connect to backend server. Make sure it's running at ${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000"}`);
    }
    
    throw new Error(error.message || "Failed to sync backlinks");
  }
}

