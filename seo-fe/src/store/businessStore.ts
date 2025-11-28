import {
  addCompetitor,
  addKeyword,
  deleteCompetitor,
  deleteKeyword,
  getBusinessInfo,
  updateBusinessBasicInfo,
  updateCompetitor,
  updateKeyword,
} from "@/actions/business.action";

export interface BusinessData {
  id: string;
  businessName: string;
  businessType: string;
  businessDescription: string;
  businessWebsiteUrl: string;
  businessCountry?: string | null;
  defaultLanguage?: string | null;
  defaultLocale?: string | null;
  keywords: Array<{
    id: string;
    keyword: string;
    keywordType: "MUST_HAVE" | "NICE_TO_HAVE";
  }>;
  competitiveAdvantage: Array<{
    id: string;
    advantage: string[];
  }>;
  competitiors: Array<{
    id: string;
    name: string;
    url: string;
  }>;
  currentRanking: Array<{
    id: string;
    website: string;
    ranking: string;
  }>;
}

export interface BusinessState {
  businessData: BusinessData | null;
  isLoading: boolean;
  lastFetched: Date | null;

  fetchBusinessData: (userId: string, forceRefresh?: boolean) => Promise<void>;
  updateBusinessInfo: (
    userId: string,
    data: {
      businessName: string;
      businessType: string;
      businessDescription: string;
      businessWebsiteUrl: string;
    }
  ) => Promise<void>;
  addBusinessKeyword: (
    userId: string,
    keyword: string,
    type: "MUST_HAVE" | "NICE_TO_HAVE"
  ) => Promise<void>;
  updateBusinessKeyword: (
    id: string,
    keyword: string,
    type: "MUST_HAVE" | "NICE_TO_HAVE"
  ) => Promise<void>;
  deleteBusinessKeyword: (id: string) => Promise<void>;
  addBusinessCompetitor: (
    userId: string,
    name: string,
    url: string
  ) => Promise<void>;
  updateBusinessCompetitor: (
    id: string,
    name: string,
    url: string
  ) => Promise<void>;
  deleteBusinessCompetitor: (id: string) => Promise<void>;
}

export const useBusinessStore = (set: any, get: any): BusinessState => ({
  businessData: null,
  isLoading: false,
  lastFetched: null,

  fetchBusinessData: async (userId: string, forceRefresh = false) => {
    const { lastFetched, isLoading, businessData } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = lastFetched ? new Date(lastFetched) : null;

    // Don't fetch if data exists and is fresh, or if already loading
    if (
      !forceRefresh &&
      (isLoading ||
        (businessData &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 5 * 60 * 1000))
    ) {
      console.log("Skipping business fetch - data is fresh or loading");
      return;
    }

    console.log(
      "Fetching business data for user:",
      userId,
      "forceRefresh:",
      forceRefresh,
      "hasData:",
      !!businessData
    );
    set({ isLoading: true });
    try {
      const businessData = await getBusinessInfo(userId);
      console.log("Business data fetched:", {
        id: businessData.id,
        defaultLocale: businessData.defaultLocale,
        defaultLanguage: businessData.defaultLanguage,
        businessCountry: businessData.businessCountry,
      });
      set({ businessData, lastFetched: now, isLoading: false });
    } catch (error) {
      console.error("Failed to fetch business data:", error);
      set({ isLoading: false });
      throw error;
    }
  },

  updateBusinessInfo: async (
    userId: string,
    data: {
      businessName: string;
      businessType: string;
      businessDescription: string;
      businessWebsiteUrl: string;
    }
  ) => {
    const updated = await updateBusinessBasicInfo(
      userId,
      data.businessName,
      data.businessType,
      data.businessDescription,
      data.businessWebsiteUrl
    );
    set((state: any) => ({
      businessData: { ...state.businessData, ...updated },
    }));
  },

  addBusinessKeyword: async (
    userId: string,
    keyword: string,
    type: "MUST_HAVE" | "NICE_TO_HAVE"
  ) => {
    const newKeyword = await addKeyword(userId, keyword, type);
    set((state: any) => ({
      businessData: {
        ...state.businessData,
        keywords: [...(state.businessData?.keywords || []), newKeyword],
      },
    }));
  },

  updateBusinessKeyword: async (
    id: string,
    keyword: string,
    type: "MUST_HAVE" | "NICE_TO_HAVE"
  ) => {
    const updatedKeyword = await updateKeyword(id, keyword, type);
    set((state: any) => ({
      businessData: {
        ...state.businessData,
        keywords:
          state.businessData?.keywords.map((k: any) =>
            k.id === id ? updatedKeyword : k
          ) || [],
      },
    }));
  },

  deleteBusinessKeyword: async (id: string) => {
    await deleteKeyword(id);
    set((state: any) => ({
      businessData: {
        ...state.businessData,
        keywords:
          state.businessData?.keywords.filter((k: any) => k.id !== id) || [],
      },
    }));
  },

  addBusinessCompetitor: async (userId: string, name: string, url: string) => {
    const newCompetitor = await addCompetitor(userId, name, url);
    set((state: any) => ({
      businessData: {
        ...state.businessData,
        competitiors: [
          ...(state.businessData?.competitiors || []),
          newCompetitor,
        ],
      },
    }));
  },

  updateBusinessCompetitor: async (id: string, name: string, url: string) => {
    const updatedCompetitor = await updateCompetitor(id, name, url);
    set((state: any) => ({
      businessData: {
        ...state.businessData,
        competitiors:
          state.businessData?.competitiors.map((c: any) =>
            c.id === id ? updatedCompetitor : c
          ) || [],
      },
    }));
  },

  deleteBusinessCompetitor: async (id: string) => {
    await deleteCompetitor(id);
    set((state: any) => ({
      businessData: {
        ...state.businessData,
        competitiors:
          state.businessData?.competitiors.filter((c: any) => c.id !== id) ||
          [],
      },
    }));
  },
});
