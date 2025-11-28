import {
  getAllBlogs,
  getBacklinks,
  getKeywords,
} from "@/actions/content.action";
import { getSitemapUrls } from "@/actions/sitemap.action";
import { KeywordGenerationStatus, keywordApi } from "@/lib/api";

// Data slice interface
interface DataSlice<T> {
  data: T;
  isLoading: boolean;
  lastFetched: Date | null;
}

// Data types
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

// Data store state
export interface DataState {
  // Data slices
  blogs: DataSlice<Blog[]>;
  keywords: DataSlice<Keyword[]>;
  backlinks: DataSlice<Backlink[]>;
  sitemap: DataSlice<string[]>;
  keywordGenerationStatus: DataSlice<KeywordGenerationStatus | null>;

  // Fetch actions
  fetchBlogs: (userId: string, forceRefresh?: boolean) => Promise<void>;
  fetchKeywords: (userId: string, forceRefresh?: boolean) => Promise<void>;
  fetchBacklinks: (userId: string, forceRefresh?: boolean) => Promise<void>;
  fetchSitemap: (userId: string, forceRefresh?: boolean) => Promise<void>;
  fetchKeywordGenerationStatus: (
    userId: string,
    forceRefresh?: boolean
  ) => Promise<void>;

  // Utility actions
  refreshAllData: (userId: string) => Promise<void>;
  clearAllData: () => void;
}

// Data store implementation
export const useDataStore = (set: any, get: any): DataState => ({
  // Initial state
  blogs: { data: [], isLoading: false, lastFetched: null },
  keywords: { data: [], isLoading: false, lastFetched: null },
  backlinks: { data: [], isLoading: false, lastFetched: null },
  sitemap: { data: [], isLoading: false, lastFetched: null },
  keywordGenerationStatus: { data: null, isLoading: false, lastFetched: null },

  // Fetch blogs
  fetchBlogs: async (userId: string, forceRefresh = false) => {
    const { blogs } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = blogs.lastFetched
      ? new Date(blogs.lastFetched)
      : null;

    if (
      !forceRefresh &&
      (blogs.isLoading ||
        (blogs.data.length > 0 &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 5 * 60 * 1000))
    ) {
      return;
    }

    set({ blogs: { ...blogs, isLoading: true } });

    try {
      const blogsData = await getAllBlogs(userId);
      set({ blogs: { data: blogsData, lastFetched: now, isLoading: false } });
    } catch (error) {
      console.error("Failed to fetch blogs:", error);
      set({ blogs: { ...blogs, isLoading: false } });
      throw error;
    }
  },

  // Fetch keywords
  fetchKeywords: async (userId: string, forceRefresh = false) => {
    const { keywords } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = keywords.lastFetched
      ? new Date(keywords.lastFetched)
      : null;

    if (
      !forceRefresh &&
      (keywords.isLoading ||
        (keywords.data.length > 0 &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 5 * 60 * 1000))
    ) {
      return;
    }

    set({ keywords: { ...keywords, isLoading: true } });

    try {
      const keywordsData = await getKeywords(userId);
      set({
        keywords: { data: keywordsData, lastFetched: now, isLoading: false },
      });
    } catch (error) {
      console.error("Failed to fetch keywords:", error);
      set({ keywords: { ...keywords, isLoading: false } });
      throw error;
    }
  },

  // Fetch backlinks
  fetchBacklinks: async (userId: string, forceRefresh = false) => {
    const { backlinks } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = backlinks.lastFetched
      ? new Date(backlinks.lastFetched)
      : null;

    if (
      !forceRefresh &&
      (backlinks.isLoading ||
        (backlinks.data.length > 0 &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 5 * 60 * 1000))
    ) {
      return;
    }

    set({ backlinks: { ...backlinks, isLoading: true } });

    try {
      const backlinksData = await getBacklinks(userId);
      set({
        backlinks: { data: backlinksData, lastFetched: now, isLoading: false },
      });
    } catch (error) {
      console.error("Failed to fetch backlinks:", error);
      set({ backlinks: { ...backlinks, isLoading: false } });
      throw error;
    }
  },

  // Fetch sitemap
  fetchSitemap: async (userId: string, forceRefresh = false) => {
    const { sitemap } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = sitemap.lastFetched
      ? new Date(sitemap.lastFetched)
      : null;

    if (
      !forceRefresh &&
      (sitemap.isLoading ||
        (sitemap.data.length > 0 &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 5 * 60 * 1000))
    ) {
      return;
    }

    set({ sitemap: { ...sitemap, isLoading: true } });

    try {
      const sitemapData = await getSitemapUrls(userId);
      set({
        sitemap: { data: sitemapData, lastFetched: now, isLoading: false },
      });
    } catch (error) {
      console.error("Failed to fetch sitemap:", error);
      set({ sitemap: { ...sitemap, isLoading: false } });
      throw error;
    }
  },

  // Fetch keyword generation status
  fetchKeywordGenerationStatus: async (
    userId: string,
    forceRefresh = false
  ) => {
    const { keywordGenerationStatus } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = keywordGenerationStatus.lastFetched
      ? new Date(keywordGenerationStatus.lastFetched)
      : null;

    if (
      !forceRefresh &&
      (keywordGenerationStatus.isLoading ||
        (keywordGenerationStatus.data &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 10 * 1000)) // 10 second cache
    ) {
      return;
    }

    set({
      keywordGenerationStatus: {
        ...keywordGenerationStatus,
        isLoading: true,
      },
    });

    try {
      const statusData = await keywordApi.getGenerationStatus(userId);
      set({
        keywordGenerationStatus: {
          data: statusData,
          lastFetched: now,
          isLoading: false,
        },
      });
    } catch (error) {
      console.error("Failed to fetch keyword generation status:", error);
      set({
        keywordGenerationStatus: {
          ...keywordGenerationStatus,
          isLoading: false,
        },
      });
      throw error;
    }
  },

  // Refresh all data
  refreshAllData: async (userId: string) => {
    await Promise.all([
      get().fetchBlogs(userId, true),
      get().fetchKeywords(userId, true),
      get().fetchBacklinks(userId, true),
      get().fetchSitemap(userId, true),
      get().fetchKeywordGenerationStatus(userId, true),
    ]);
  },

  // Clear all data
  clearAllData: () => {
    set({
      blogs: { data: [], isLoading: false, lastFetched: null },
      keywords: { data: [], isLoading: false, lastFetched: null },
      backlinks: { data: [], isLoading: false, lastFetched: null },
      sitemap: { data: [], isLoading: false, lastFetched: null },
      keywordGenerationStatus: {
        data: null,
        isLoading: false,
        lastFetched: null,
      },
    });
    localStorage.removeItem("seo-tool-store");
  },
});
