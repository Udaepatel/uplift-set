import z from "zod";

export const KEYWORD_ALL = z.object({
  businessId: z.string(),
  userId: z.string(),
});

export const KEYWORD_DATA_FOR_DB = z.object({
  data: z.array(
    z.object({
      keyword: z.string(),
      publishDate: z.string(),
      publishTime: z.string(),
      keywordDiffculty: z.string(),
      keywordSearchVolume: z.string(),
      userId: z.string(),
      keywordCategory: z.string().optional(),
      keywordIntent: z.string().optional(),
      // 🆕 NEW: DataForSEO fields (optional)
      keywordCpc: z.number().nullable().optional(),
      keywordCompetition: z.number().nullable().optional(),
      keywordTrend: z.string().nullable().optional(), // JSON string
      keywordMonthlySearches: z.number().nullable().optional(),
      keywordClicks: z.number().nullable().optional(),
      keywordImpressions: z.number().nullable().optional(),
      keywordCTR: z.number().nullable().optional(),
      keywordLowTopOfPageBid: z.number().nullable().optional(),
      keywordHighTopOfPageBid: z.number().nullable().optional(),
      keywordDataUpdatedAt: z.string().nullable().optional(), // ISO string
    })
  ),
});

export const GET_KEYWORD = z.object({
  userId: z.string(),
});

export const GENERATE_KEYWORD_VALIDATION = z.object({
  userId: z.string(),
});

export const DELETE_KEYWORD = z.object({
  id: z.string(),
});

export const GENERATE_MISSING_KEYWORD = z.object({
  userId: z.string(),
});

export const ADD_KEYWORD_INSTRUCTIONS = z.object({
  keywordId: z.string(),
  keywordInstruction: z.string(),
});

export const GENERATE_SINGLE_MISSING_KEYWORD = z.object({
  userId: z.string(),
  publishDate: z.string(),
  publishTime: z.string(),
  instructions: z.string().min(1, "Instructions are required"),
});
