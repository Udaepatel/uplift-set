"use server";

import { prisma } from "@/config/db.config";

// Get dashboard statistics
export async function getDashboardStats(userId: string) {
  try {
    // Get total blogs count
    const totalBlogs = await prisma.blog.count({
      where: { userId },
    });

    // Get published blogs count
    const publishedBlogs = await prisma.blog.count({
      where: {
        userId,
        status: "PUBLISH",
      },
    });

    // Get total backlinks count
    const totalBacklinks = await prisma.backlinks.count({
      where: {
        business: {
          userId: userId,
        },
      },
    });

    // Get pending tasks (keywords without blogs)
    const pendingTasks = await prisma.plan.count({
      where: {
        userId,
        blogId: null,
        deletedAt: null,
      },
    });

    // Get total keywords
    const totalKeywords = await prisma.plan.count({
      where: {
        userId,
        deletedAt: null,
      },
    });

    // Get WordPress integration status
    const wordpressIntegration = await prisma.wordPressintegration.findUnique({
      where: { userId },
    });

    // Get Google My Business integration status
    const gmbIntegration = await prisma.googleMyBusiness.findUnique({
      where: { userId },
    });

    return {
      totalContent: totalBlogs,
      publishedContent: publishedBlogs,
      totalBacklinks,
      pendingTasks,
      totalKeywords,
      wordpressConnected: !!wordpressIntegration,
      gmbConnected: !!gmbIntegration,
      completionRate:
        totalBlogs > 0 ? Math.round((publishedBlogs / totalBlogs) * 100) : 0,
    };
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    throw new Error("Failed to fetch dashboard statistics");
  }
}

// Get recent activity
export async function getRecentActivity(userId: string) {
  try {
    const activities: Array<{
      id: string;
      type: "content" | "backlink" | "analysis";
      title: string;
      status: "completed" | "pending" | "error";
      timestamp: string;
      createdAt: Date;
    }> = [];

    // Get recent blogs
    const recentBlogs = await prisma.blog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
      },
    });

    // Get recent backlinks
    const recentBacklinks = await prisma.backlinks.findMany({
      where: {
        business: {
          userId: userId,
        },
      },
      orderBy: { createdAt: "desc" },
      take: 2,
      select: {
        id: true,
        sourceBlogUrl: true,
        createdAt: true,
      },
    });

    // Get recent keyword completions
    const recentKeywords = await prisma.plan.findMany({
      where: {
        userId,
        blogId: { not: null },
        deletedAt: null,
      },
      orderBy: { updatedAt: "desc" },
      take: 2,
      select: {
        id: true,
        keyword: true,
        updatedAt: true,
      },
    });

    // Format activities
    recentBlogs.forEach((blog) => {
      activities.push({
        id: `blog-${blog.id}`,
        type: "content" as const,
        title: blog.title,
        status: blog.status === "PUBLISH" ? "completed" : "pending",
        timestamp: formatTimeAgo(blog.createdAt),
        createdAt: blog.createdAt,
      });
    });

    recentBacklinks.forEach((backlink) => {
      activities.push({
        id: `backlink-${backlink.id}`,
        type: "backlink" as const,
        title: `New backlink from ${extractDomain(backlink.sourceBlogUrl)}`,
        status: "completed" as const,
        timestamp: formatTimeAgo(backlink.createdAt),
        createdAt: backlink.createdAt,
      });
    });

    recentKeywords.forEach((keyword) => {
      activities.push({
        id: `keyword-${keyword.id}`,
        type: "analysis" as const,
        title: `Content created for "${keyword.keyword}"`,
        status: "completed" as const,
        timestamp: formatTimeAgo(keyword.updatedAt),
        createdAt: keyword.updatedAt,
      });
    });

    // Sort by creation date and return top 5
    return activities
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 5);
  } catch (error) {
    console.error("Error fetching recent activity:", error);
    throw new Error("Failed to fetch recent activity");
  }
}

// Get upcoming content (scheduled keywords)
export async function getUpcomingContent(userId: string) {
  try {
    const upcomingKeywords = await prisma.plan.findMany({
      where: {
        userId,
        blogId: null,
        deletedAt: null,
        publishDate: {
          gte: new Date().toISOString().split("T")[0], // Today or later
        },
      },
      orderBy: { publishDate: "asc" },
      take: 5,
      select: {
        id: true,
        keyword: true,
        publishDate: true,
        publishTime: true,
        keywordDiffculty: true,
        keywordSearchVolume: true,
      },
    });

    return upcomingKeywords.map((keyword) => ({
      id: keyword.id,
      keyword: keyword.keyword,
      publishDate: keyword.publishDate,
      publishTime: keyword.publishTime,
      difficulty: keyword.keywordDiffculty,
      searchVolume: keyword.keywordSearchVolume,
    }));
  } catch (error) {
    console.error("Error fetching upcoming content:", error);
    throw new Error("Failed to fetch upcoming content");
  }
}

// Get keyword opportunities (keywords without content)
export async function getKeywordOpportunities(userId: string) {
  try {
    const opportunities = await prisma.plan.findMany({
      where: {
        userId,
        blogId: null,
        deletedAt: null,
      },
      orderBy: { keywordSearchVolume: "desc" },
      take: 5,
      select: {
        id: true,
        keyword: true,
        keywordDiffculty: true,
        keywordSearchVolume: true,
        publishDate: true,
      },
    });

    return opportunities.map((opportunity) => ({
      id: opportunity.id,
      keyword: opportunity.keyword,
      difficulty: opportunity.keywordDiffculty,
      searchVolume: opportunity.keywordSearchVolume,
      publishDate: opportunity.publishDate,
    }));
  } catch (error) {
    console.error("Error fetching keyword opportunities:", error);
    throw new Error("Failed to fetch keyword opportunities");
  }
}

// Helper functions
function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600)
    return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400)
    return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000)
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return `${Math.floor(diffInSeconds / 2592000)} months ago`;
}

function extractDomain(url: string): string {
  try {
    const domain = new URL(url).hostname;
    return domain.replace("www.", "");
  } catch {
    return url;
  }
}
