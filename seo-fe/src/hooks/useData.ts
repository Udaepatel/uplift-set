import { useAppStore } from "@/store";
import { useUser } from "@clerk/nextjs";
import { useEffect } from "react";

// Main data hook
export function useData() {
  const { isLoaded, isSignedIn, user } = useUser();
  const dataStore = useAppStore();

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      // Auto-fetch all data on first load
      dataStore.fetchBlogs(user.id, false);
      dataStore.fetchKeywords(user.id, false);
      dataStore.fetchBacklinks(user.id, false);
      dataStore.fetchSitemap(user.id, false);
    }
  }, [isLoaded, isSignedIn, user?.id]);

  return dataStore;
}

// Individual data hooks
export function useBlogs() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { blogs, fetchBlogs } = useAppStore();

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchBlogs(user.id, false);
    }
  }, [isLoaded, isSignedIn, user?.id, fetchBlogs]);

  return {
    data: blogs?.data || [],
    isLoading: blogs?.isLoading || false,
    lastFetched: blogs?.lastFetched || null,
    fetchBlogs,
  };
}

export function useKeywords() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { keywords, fetchKeywords } = useAppStore();

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchKeywords(user.id, false);
    }
  }, [isLoaded, isSignedIn, user?.id, fetchKeywords]);

  return {
    data: keywords?.data || [],
    isLoading: keywords?.isLoading || false,
    lastFetched: keywords?.lastFetched || null,
    fetchKeywords,
  };
}

export function useBacklinks() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { backlinks, fetchBacklinks } = useAppStore();

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchBacklinks(user.id, false);
    }
  }, [isLoaded, isSignedIn, user?.id, fetchBacklinks]);

  return {
    data: backlinks?.data || [],
    isLoading: backlinks?.isLoading || false,
    lastFetched: backlinks?.lastFetched || null,
    fetchBacklinks,
  };
}

export function useSitemap() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { sitemap, fetchSitemap } = useAppStore();

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchSitemap(user.id, false);
    }
  }, [isLoaded, isSignedIn, user?.id, fetchSitemap]);

  return {
    data: sitemap?.data || [],
    isLoading: sitemap?.isLoading || false,
    lastFetched: sitemap?.lastFetched || null,
    fetchSitemap,
  };
}
