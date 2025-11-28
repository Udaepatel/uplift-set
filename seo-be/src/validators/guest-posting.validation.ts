import z from "zod";

// ============================================
// Publisher Validations
// ============================================

export const CREATE_PUBLISHER = z.object({
  name: z.string().min(1, "Publisher name is required"),
  websiteUrl: z.string().url("Invalid website URL"),
  niche: z.string().optional(),
  contactEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  contactName: z.string().optional(),
  submissionGuidelines: z.string().optional(),
  acceptedFormats: z.array(z.string()).optional(),
  minWordCount: z.number().int().positive().optional(),
  maxWordCount: z.number().int().positive().optional(),
  requiresPayment: z.boolean().optional(),
  priceRange: z.string().optional(),
  acceptsLinks: z.boolean().optional(),
  maxLinksPerPost: z.number().int().positive().optional(),
  linkTypesAllowed: z.array(z.string()).optional(),
  responseTime: z.string().optional(),
  notes: z.string().optional(),
});

export const UPDATE_PUBLISHER = CREATE_PUBLISHER.partial().extend({
  isActive: z.boolean().optional(),
  acceptanceRate: z.number().min(0).max(1).optional(),
});

export const GET_PUBLISHERS = z.object({
  userId: z.string(),
  niche: z.string().optional(),
  minDomainAuthority: z.number().int().min(0).max(100).optional(),
  isActive: z.boolean().optional(),
  source: z.string().optional(),
  isSuggested: z.boolean().optional(), // Filter by suggested status
});

export const GET_PUBLISHER_BY_ID = z.object({
  userId: z.string(),
  publisherId: z.string(),
});

export const DELETE_PUBLISHER = z.object({
  userId: z.string(),
  publisherId: z.string(),
});

export const ENRICH_PUBLISHER_METRICS = z.object({
  userId: z.string(),
  publisherId: z.string(),
});

// ============================================
// Campaign Validations
// ============================================

export const CREATE_CAMPAIGN = z.object({
  userId: z.string(),
  businessId: z.string(),
  name: z.string().min(1, "Campaign name is required"),
  description: z.string().optional(),
  targetKeywords: z.array(z.string()).optional(),
  targetNiche: z.string().optional(),
  minDomainAuthority: z.number().int().min(0).max(100).optional(),
  maxBudget: z.number().positive().optional(),
  targetLinks: z.number().int().positive().default(10),
  startDate: z.string().datetime().optional().or(z.literal("")),
  endDate: z.string().datetime().optional().or(z.literal("")),
  autoCreateSubmissions: z.boolean().optional().default(false),
  autoGeneratePitch: z.boolean().optional().default(false),
  autoSendPitch: z.boolean().optional().default(false),
  autoApprovePublishers: z.boolean().optional().default(false),
  autoPitchDelayHours: z.number().int().min(0).max(168).optional(),
  maxSubmissionsPerDay: z.number().int().min(1).max(50).optional().default(5),
});

export const UPDATE_CAMPAIGN = z.object({
  userId: z.string(),
  campaignId: z.string(),
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  targetKeywords: z.array(z.string()).optional(),
  targetNiche: z.string().optional(),
  minDomainAuthority: z.number().int().min(0).max(100).optional(),
  maxBudget: z.number().positive().optional(),
  targetLinks: z.number().int().positive().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"]).optional(),
  startDate: z.string().datetime().optional().or(z.literal("")),
  endDate: z.string().datetime().optional().or(z.literal("")),
  autoCreateSubmissions: z.boolean().optional(),
  autoGeneratePitch: z.boolean().optional(),
  autoSendPitch: z.boolean().optional(),
  autoApprovePublishers: z.boolean().optional(),
  autoPitchDelayHours: z.number().int().min(0).max(168).optional(),
  maxSubmissionsPerDay: z.number().int().min(1).max(50).optional(),
});

export const GET_CAMPAIGNS = z.object({
  userId: z.string(),
  businessId: z.string().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"]).optional(),
});

export const GET_CAMPAIGN_BY_ID = z.object({
  userId: z.string(),
  campaignId: z.string(),
});

export const DELETE_CAMPAIGN = z.object({
  userId: z.string(),
  campaignId: z.string(),
});

export const GET_CAMPAIGN_ANALYTICS = z.object({
  userId: z.string(),
  campaignId: z.string(),
});

// ============================================
// Submission Validations
// ============================================

export const CREATE_SUBMISSION = z.object({
  userId: z.string(),
  campaignId: z.string().optional(),
  publisherId: z.string().min(1, "Publisher ID is required"),
  blogId: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  proposedTopic: z.string().optional(),
  pitchEmail: z.string().optional(),
  customContent: z.string().optional(),
  cost: z.number().positive().optional(),
  currency: z.string().default("USD"),
  internalNotes: z.string().optional(),
});

export const UPDATE_SUBMISSION = z.object({
  userId: z.string(),
  submissionId: z.string(),
  title: z.string().min(1).optional(),
  proposedTopic: z.string().optional(),
  pitchEmail: z.string().optional(),
  customContent: z.string().optional(),
  cost: z.number().positive().optional(),
  currency: z.string().optional(),
  internalNotes: z.string().optional(),
});

export const UPDATE_SUBMISSION_STATUS = z.object({
  userId: z.string(),
  submissionId: z.string(),
  status: z.enum([
    "DRAFT",
    "PITCHED",
    "ACCEPTED",
    "REJECTED",
    "PUBLISHED",
    "EXPIRED",
  ]),
  publishedUrl: z.string().url().optional().or(z.literal("")),
  publishedTitle: z.string().optional(),
  backlinksReceived: z.array(z.string().url()).optional(),
  rejectionReason: z.string().optional(),
});

export const GET_SUBMISSIONS = z.object({
  userId: z.string(),
  campaignId: z.string().optional(),
  publisherId: z.string().optional(),
  status: z
    .enum(["DRAFT", "PITCHED", "ACCEPTED", "REJECTED", "PUBLISHED", "EXPIRED"])
    .optional(),
  blogId: z.string().optional(),
});

export const GET_SUBMISSION_BY_ID = z.object({
  userId: z.string(),
  submissionId: z.string(),
});

export const DELETE_SUBMISSION = z.object({
  userId: z.string(),
  submissionId: z.string(),
});

// ============================================
// Analytics Validations
// ============================================

export const GET_PUBLISHER_PERFORMANCE = z.object({
  userId: z.string(),
  publisherId: z.string(),
});

