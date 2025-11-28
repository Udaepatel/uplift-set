import {
  createOrUpdateWordPressIntegration,
  deleteWordPressIntegration,
  getWordPressInfo,
} from "@/actions/wordpress.action";

export interface WordPressIntegration {
  id: string;
  websiteUrl: string;
  username: string;
  app_password: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WordPressState {
  integration: WordPressIntegration | null;
  isLoading: boolean;
  lastFetched: Date | null;

  fetchWordPressData: (userId: string, forceRefresh?: boolean) => Promise<void>;
  connectWordPress: (
    userId: string,
    websiteUrl: string,
    username: string,
    appPassword: string
  ) => Promise<void>;
  updateWordPressCredentials: (
    userId: string,
    websiteUrl: string,
    username: string,
    appPassword: string
  ) => Promise<void>;
  deleteWordPressIntegration: (userId: string) => Promise<void>;
}

export const useWordPressStore = (set: any, get: any): WordPressState => ({
  integration: null,
  isLoading: false,
  lastFetched: null,

  fetchWordPressData: async (userId: string, forceRefresh = false) => {
    const { lastFetched, isLoading, integration } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = lastFetched ? new Date(lastFetched) : null;

    // Don't fetch if data exists and is fresh, or if already loading
    if (
      !forceRefresh &&
      (isLoading ||
        (integration &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 5 * 60 * 1000))
    ) {
      console.log("Skipping WordPress fetch - data is fresh or loading");
      return;
    }

    console.log(
      "Fetching WordPress data for user:",
      userId,
      "forceRefresh:",
      forceRefresh,
      "hasData:",
      !!integration
    );
    set({ isLoading: true });
    try {
      const integration = await getWordPressInfo(userId);
      console.log("WordPress data fetched:", integration);
      set({ integration, lastFetched: now, isLoading: false });
    } catch (error) {
      console.error("Failed to fetch WordPress data:", error);
      set({ isLoading: false });
      throw error;
    }
  },

  connectWordPress: async (
    userId: string,
    websiteUrl: string,
    username: string,
    appPassword: string
  ) => {
    set({ isLoading: true });
    try {
      const integration = await createOrUpdateWordPressIntegration(
        userId,
        websiteUrl,
        username,
        appPassword
      );
      set({ integration, isLoading: false });
    } catch (error) {
      console.error("Failed to connect WordPress:", error);
      set({ isLoading: false });
      throw error;
    }
  },

  updateWordPressCredentials: async (
    userId: string,
    websiteUrl: string,
    username: string,
    appPassword: string
  ) => {
    set({ isLoading: true });
    try {
      const integration = await createOrUpdateWordPressIntegration(
        userId,
        websiteUrl,
        username,
        appPassword
      );
      set({ integration, isLoading: false });
    } catch (error) {
      console.error("Failed to update WordPress credentials:", error);
      set({ isLoading: false });
      throw error;
    }
  },

  deleteWordPressIntegration: async (userId: string) => {
    set({ isLoading: true });
    try {
      await deleteWordPressIntegration(userId);
      set({ integration: null, isLoading: false });
    } catch (error) {
      console.error("Failed to delete WordPress integration:", error);
      set({ isLoading: false });
      throw error;
    }
  },
});
