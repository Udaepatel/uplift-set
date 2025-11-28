import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

// Store slices
import { BusinessState, useBusinessStore } from "./businessStore";
import { ContentState, useContentStore } from "./contentStore";
import { DashboardState, useDashboardStore } from "./dashboardStore";
import { DataState, useDataStore } from "./dataStore";
import { useWordPressStore, WordPressState } from "./wordPressStore";

// Combined store type
type AppStore = DashboardState &
  BusinessState &
  WordPressState &
  ContentState &
  DataState;

// Combined store
export const useAppStore = create<AppStore>()(
  persist(
    immer((set, get) => ({
      // Dashboard state
      ...useDashboardStore(set, get),
      // Business state
      ...useBusinessStore(set, get),
      // WordPress state
      ...useWordPressStore(set, get),
      // Content state
      ...useContentStore(set, get),
      // Data state
      ...useDataStore(set, get),
    })),
    {
      name: "seo-tool-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Only persist certain parts - we'll persist the entire state for now
        ...state,
      }),
    }
  )
);
