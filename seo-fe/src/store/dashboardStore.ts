import {
  getDashboardStats,
  getKeywordOpportunities,
  getRecentActivity,
  getUpcomingContent,
} from "@/actions/dashboard.action";

export interface DashboardStats {
  totalContent: number;
  publishedContent: number;
  totalBacklinks: number;
  pendingTasks: number;
  totalKeywords: number;
  wordpressConnected: boolean;
  gmbConnected: boolean;
  completionRate: number;
}

export interface ActivityItem {
  id: string;
  type: "content" | "backlink" | "analysis";
  title: string;
  status: "completed" | "pending" | "error";
  timestamp: string;
}

export interface UpcomingContent {
  id: string;
  keyword: string;
  publishDate: string;
  publishTime: string;
  difficulty: string;
  searchVolume: string;
}

export interface KeywordOpportunity {
  id: string;
  keyword: string;
  difficulty: string;
  searchVolume: string;
  publishDate: string;
}

export interface DashboardState {
  // Data
  stats: DashboardStats | null;
  recentActivity: ActivityItem[];
  upcomingContent: UpcomingContent[];
  keywordOpportunities: KeywordOpportunity[];

  // Loading states
  isLoading: boolean;
  lastFetched: Date | null;

  // Actions
  fetchDashboardData: (userId: string, forceRefresh?: boolean) => Promise<void>;
  updateStats: (stats: DashboardStats) => void;
  addActivity: (activity: ActivityItem) => void;
  refreshData: (userId: string) => Promise<void>;
}

export const useDashboardStore = (set: any, get: any): DashboardState => ({
  // Initial state
  stats: null,
  recentActivity: [],
  upcomingContent: [],
  keywordOpportunities: [],
  isLoading: false,
  lastFetched: null,

  // Actions
  fetchDashboardData: async (userId: string, forceRefresh = false) => {
    const { lastFetched, isLoading, stats } = get();
    const now = new Date();

    // Convert lastFetched to Date if it's a string (from localStorage)
    const lastFetchedDate = lastFetched ? new Date(lastFetched) : null;

    // Don't fetch if data exists and is fresh, or if already loading
    if (
      !forceRefresh &&
      (isLoading ||
        (stats &&
          lastFetchedDate &&
          now.getTime() - lastFetchedDate.getTime() < 5 * 60 * 1000))
    ) {
      console.log("Skipping dashboard fetch - data is fresh or loading");
      return;
    }

    console.log(
      "Fetching dashboard data for user:",
      userId,
      "forceRefresh:",
      forceRefresh,
      "hasData:",
      !!stats
    );
    set({ isLoading: true });
    try {
      const [stats, activity, upcoming, opportunities] = await Promise.all([
        getDashboardStats(userId),
        getRecentActivity(userId),
        getUpcomingContent(userId),
        getKeywordOpportunities(userId),
      ]);

      console.log("Dashboard data fetched:", {
        stats,
        activity,
        upcoming,
        opportunities,
      });
      set({
        stats,
        recentActivity: activity,
        upcomingContent: upcoming,
        keywordOpportunities: opportunities,
        lastFetched: now,
        isLoading: false,
      });
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
      set({ isLoading: false });
      throw error;
    }
  },

  updateStats: (stats: DashboardStats) => set({ stats }),

  addActivity: (activity: ActivityItem) =>
    set((state: any) => ({
      recentActivity: [activity, ...state.recentActivity.slice(0, 4)],
    })),

  refreshData: async (userId: string) => {
    set({ lastFetched: null }); // Force refresh
    return get().fetchDashboardData(userId);
  },
});
