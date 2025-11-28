import { z } from "zod";

/**
 * Get backlinks with filters
 */
export const GET_BACKLINKS = z.object({
  userId: z.string().uuid(),
  filters: z
    .object({
      status: z.enum(["active", "lost", "new", "reviewed"]).optional(),
      linkType: z.enum(["dofollow", "nofollow", "sponsored", "ugc"]).optional(),
      minDomainAuthority: z.number().min(0).max(100).optional(),
      maxSpamScore: z.number().min(0).max(100).optional(),
      sourceDomain: z.string().optional(),
      anchorText: z.string().optional(),
    })
    .optional(),
  pagination: z
    .object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(20),
    })
    .optional(),
  sortBy: z
    .enum(["domainAuthority", "pageAuthority", "firstSeen", "lastSeen"])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

/**
 * Sync backlinks
 */
export const SYNC_BACKLINKS = z.object({
  userId: z.string().uuid(),
  targetDomain: z.string().url().optional(),
});

/**
 * Get referring domains
 */
export const GET_REFERRING_DOMAINS = z.object({
  userId: z.string().uuid(),
  limit: z.number().min(1).max(100).default(20).optional(),
});

/**
 * Get anchor texts
 */
export const GET_ANCHOR_TEXTS = z.object({
  userId: z.string().uuid(),
  limit: z.number().min(1).max(100).default(20).optional(),
});

