import {
  addKeywordInstruction,
  deleteKeywordById,
  generateBlogForKeyword,
} from "@/actions/content.action";
import { keywordApi } from "@/lib/api";

export interface Blog {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  categories: string[];
  tags: string[];
  slug: string;
  status: "DRAFT" | "PUBLISH";
  seoScore?: number | null;
  analytics?: {
    contentQualityScore?: number;
    rankingPotential?: "HIGH" | "MEDIUM" | "LOW";
    conversionPotential?: "HIGH" | "MEDIUM" | "LOW";
    externalLinksCount?: number;
  } | null;
  meta: {
    seo_title: string;
    seo_description: string;
    focus_keyword: string;
    keywords: string[];
  };
  customField: {
    reading_time: string;
    rating: number;
  };
  featured_media: string;
  blogPublishTime: string;
  blogPublishDate: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Keyword {
  id: string;
  keyword: string;
  keywordInstructions: string | null;
  publishDate: string;
  publishTime: string;
  keywordDiffculty: string;
  keywordSearchVolume: string;
  blogId: string | null;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  // 🆕 DataForSEO real-time metrics
  keywordCpc?: number | null;
  keywordCompetition?: number | null;
  keywordTrend?: Array<{ year: number; month: number; searchVolume: number }> | null;
  keywordMonthlySearches?: number | null;
  keywordClicks?: number | null;
  keywordImpressions?: number | null;
  keywordCTR?: number | null;
  keywordLowTopOfPageBid?: number | null;
  keywordHighTopOfPageBid?: number | null;
  keywordDataUpdatedAt?: string | null;
}

export interface Backlink {
  id: string;
  sourceBlogUrl: string;
  sourceBusinessId: string;
  referredBlogUrl: string;
  referredBusinessId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContentState {
  // Content management actions (no data storage - data is handled by dataStore)
  addBlog: (blog: Blog) => void;
  updateBlog: (id: string, updates: Partial<Blog>) => void;
  deleteBlog: (id: string) => void;
  addKeyword: (keyword: Keyword) => void;
  updateKeyword: (id: string, updates: Partial<Keyword>) => void;
  deleteKeyword: (id: string) => void;
  addBacklink: (backlink: Backlink) => void;
  deleteKeywordById: (keywordId: string) => Promise<void>;
  addKeywordInstruction: (
    keywordId: string,
    instruction: string
  ) => Promise<void>;
  generateBlogForKeyword: (keywordId: string, userId: string) => Promise<void>;
  generateKeywords: (userId: string) => Promise<void>;
}

export const useContentStore = (set: any, get: any): ContentState => ({
  // Content management actions only - data fetching is handled by dataStore

  addBlog: (blog: Blog) => {
    // This would typically update the dataStore or call a server action
  },

  updateBlog: (id: string, updates: Partial<Blog>) => {
    // This would typically update the dataStore or call a server action
  },

  deleteBlog: (id: string) => {
    // This would typically update the dataStore or call a server action
  },

  addKeyword: (keyword: Keyword) => {
    // This would typically update the dataStore or call a server action
  },

  updateKeyword: (id: string, updates: Partial<Keyword>) => {
    // This would typically update the dataStore or call a server action
  },

  deleteKeyword: (id: string) => {
    // This would typically update the dataStore or call a server action
  },

  addBacklink: (backlink: Backlink) => {
    // This would typically update the dataStore or call a server action
  },

  deleteKeywordById: async (keywordId: string) => {
    try {
      await deleteKeywordById(keywordId);
      // Refresh dataStore after deletion
      const { fetchKeywords } = get();
      // Note: We would need userId here, but this function doesn't have it
      // This is a limitation of the current design
    } catch (error) {
      console.error("Failed to delete keyword:", error);
      throw error;
    }
  },

  addKeywordInstruction: async (keywordId: string, instruction: string) => {
    try {
      await addKeywordInstruction(keywordId, instruction);
      // Refresh dataStore after update
    } catch (error) {
      console.error("Failed to add keyword instruction:", error);
      throw error;
    }
  },

  generateBlogForKeyword: async (keywordId: string, userId: string) => {
    try {
      await generateBlogForKeyword(keywordId, userId);
      // Refresh dataStore after generation
      const { fetchKeywords } = get();
      await fetchKeywords(userId, true); // Force refresh
    } catch (error) {
      console.error("Failed to generate blog:", error);
      throw error;
    }
  },

  generateKeywords: async (userId: string) => {
    try {
      const result = await keywordApi.generateKeywords(userId);

      // Start polling for status updates if generation started
      if (result.status === "processing") {
        const { fetchKeywordGenerationStatus } = get();
        await fetchKeywordGenerationStatus(userId, true);
      }

      // Don't return the result to match the interface
    } catch (error) {
      console.error("Failed to generate keywords:", error);
      throw error;
    }
  },
});
