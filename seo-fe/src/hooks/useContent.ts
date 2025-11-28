import { useAppStore } from "@/store";
import { useUser } from "@clerk/nextjs";

export function useContent() {
  const { isLoaded, isSignedIn, user } = useUser();
  const {
    // Data from dataStore
    blogs,
    keywords,
    backlinks,
    sitemap,
    // Content management actions from contentStore
    addBlog,
    updateBlog,
    deleteBlog,
    addKeyword,
    updateKeyword,
    deleteKeyword,
    addBacklink,
    deleteKeywordById,
    addKeywordInstruction,
    generateBlogForKeyword,
    generateKeywords,
  } = useAppStore();

  return {
    // Data access
    blogs: blogs.data,
    keywords: keywords.data,
    backlinks: backlinks.data,
    sitemapUrls: sitemap.data,
    isLoading:
      blogs.isLoading ||
      keywords.isLoading ||
      backlinks.isLoading ||
      sitemap.isLoading,
    // Content management actions
    addBlog,
    updateBlog,
    deleteBlog,
    addKeyword,
    updateKeyword,
    deleteKeyword,
    addBacklink,
    deleteKeywordById,
    addKeywordInstruction,
    generateBlogForKeyword: (keywordId: string) =>
      user?.id && generateBlogForKeyword(keywordId, user.id),
    generateKeywords: () => user?.id && generateKeywords(user.id),
  };
}
