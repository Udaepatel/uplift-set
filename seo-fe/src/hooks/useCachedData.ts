import {
  getAllBlogs,
  getBacklinks,
  getKeywords,
} from "@/actions/content.action";
import { getSitemapUrls } from "@/actions/sitemap.action";
import { cache, CACHE_KEYS } from "@/lib/cache";
import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

// Generic hook for cached data fetching
function useCachedData<T>(
  cacheKey: string,
  fetchFunction: (userId: string) => Promise<T>,
  dependencies: any[] = []
) {
  const { isLoaded, isSignedIn, user } = useUser();
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user?.id) {
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Check cache first
        const cachedData = cache.get<T>(cacheKey);
        if (cachedData) {
          setData(cachedData);
          setIsLoading(false);
          return;
        }

        // Fetch from server if not in cache
        const freshData = await fetchFunction(user.id);

        // Cache the data
        cache.set(cacheKey, freshData);

        setData(freshData);
      } catch (err) {
        console.error(`Error fetching data for ${cacheKey}:`, err);
        setError("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [isLoaded, isSignedIn, user?.id, cacheKey, ...dependencies]);

  const refetch = async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      setError(null);

      // Clear cache and fetch fresh data
      cache.delete(cacheKey);
      const freshData = await fetchFunction(user.id);

      // Cache the fresh data
      cache.set(cacheKey, freshData);

      setData(freshData);
    } catch (err) {
      console.error(`Error refetching data for ${cacheKey}:`, err);
      setError("Failed to refresh data");
    } finally {
      setIsLoading(false);
    }
  };

  return { data, isLoading, error, refetch };
}

// Specific hooks for each data type
export function useCachedBlogs() {
  const { user } = useUser();
  return useCachedData(user?.id ? CACHE_KEYS.BLOGS(user.id) : "", getAllBlogs);
}

export function useCachedKeywords() {
  const { user } = useUser();
  return useCachedData(
    user?.id ? CACHE_KEYS.KEYWORDS(user.id) : "",
    getKeywords
  );
}

export function useCachedBacklinks() {
  const { user } = useUser();
  return useCachedData(
    user?.id ? CACHE_KEYS.BACKLINKS(user.id) : "",
    getBacklinks
  );
}

export function useCachedSitemap() {
  const { user } = useUser();
  return useCachedData(
    user?.id ? CACHE_KEYS.SITEMAP(user.id) : "",
    getSitemapUrls
  );
}

// Hook that provides all cached data
export function useAllCachedData() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [allData, setAllData] = useState<{
    blogs: any[] | null;
    keywords: any[] | null;
    backlinks: any[] | null;
    sitemap: any[] | null;
  }>({
    blogs: null,
    keywords: null,
    backlinks: null,
    sitemap: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user?.id) {
      setIsLoading(false);
      return;
    }

    const fetchAllData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const userId = user.id;

        // Check if all data is cached
        const blogsKey = CACHE_KEYS.BLOGS(userId);
        const keywordsKey = CACHE_KEYS.KEYWORDS(userId);
        const backlinksKey = CACHE_KEYS.BACKLINKS(userId);
        const sitemapKey = CACHE_KEYS.SITEMAP(userId);

        const cachedBlogs = cache.get(blogsKey);
        const cachedKeywords = cache.get(keywordsKey);
        const cachedBacklinks = cache.get(backlinksKey);
        const cachedSitemap = cache.get(sitemapKey);

        // If all data is cached, use it
        if (cachedBlogs && cachedKeywords && cachedBacklinks && cachedSitemap) {
          setAllData({
            blogs: cachedBlogs as any[],
            keywords: cachedKeywords as any[],
            backlinks: cachedBacklinks as any[],
            sitemap: cachedSitemap as any[],
          });
          setIsLoading(false);
          return;
        }

        // Fetch missing data in parallel
        const promises = [];

        if (!cachedBlogs)
          promises.push(
            getAllBlogs(userId).then((data) => ({ type: "blogs", data }))
          );
        if (!cachedKeywords)
          promises.push(
            getKeywords(userId).then((data) => ({ type: "keywords", data }))
          );
        if (!cachedBacklinks)
          promises.push(
            getBacklinks(userId).then((data) => ({ type: "backlinks", data }))
          );
        if (!cachedSitemap)
          promises.push(
            getSitemapUrls(userId).then((data) => ({ type: "sitemap", data }))
          );

        const results = await Promise.all(promises);

        // Update cache and set data
        const newData = {
          blogs: (cachedBlogs as any[]) || null,
          keywords: (cachedKeywords as any[]) || null,
          backlinks: (cachedBacklinks as any[]) || null,
          sitemap: (cachedSitemap as any[]) || null,
        };

        results.forEach(({ type, data }) => {
          (newData as any)[type] = data;
          cache.set(
            CACHE_KEYS[type.toUpperCase() as keyof typeof CACHE_KEYS](userId),
            data
          );
        });

        setAllData(newData);
      } catch (err) {
        console.error("Error fetching all data:", err);
        setError("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllData();
  }, [isLoaded, isSignedIn, user?.id]);

  const refetchAll = async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      setError(null);

      const userId = user.id;

      // Clear all caches
      cache.delete(CACHE_KEYS.BLOGS(userId));
      cache.delete(CACHE_KEYS.KEYWORDS(userId));
      cache.delete(CACHE_KEYS.BACKLINKS(userId));
      cache.delete(CACHE_KEYS.SITEMAP(userId));

      // Fetch all data in parallel
      const [blogs, keywords, backlinks, sitemap] = await Promise.all([
        getAllBlogs(userId),
        getKeywords(userId),
        getBacklinks(userId),
        getSitemapUrls(userId),
      ]);

      // Cache all data
      cache.set(CACHE_KEYS.BLOGS(userId), blogs);
      cache.set(CACHE_KEYS.KEYWORDS(userId), keywords);
      cache.set(CACHE_KEYS.BACKLINKS(userId), backlinks);
      cache.set(CACHE_KEYS.SITEMAP(userId), sitemap);

      setAllData({ blogs, keywords, backlinks, sitemap });
    } catch (err) {
      console.error("Error refetching all data:", err);
      setError("Failed to refresh data");
    } finally {
      setIsLoading(false);
    }
  };

  return { ...allData, isLoading, error, refetchAll };
}
