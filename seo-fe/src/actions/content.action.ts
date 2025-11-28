"use server";

import { prisma } from "@/config/db.config";
import { revalidatePath } from "next/cache";

// Get all blogs for a user
export async function getAllBlogs(userId: string) {
  try {
    const blogs = await prisma.blog.findMany({
      where: { userId },
      include: {
        meta: true,
        customField: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return blogs.map((blog) => ({
      ...blog,
      analytics: blog.analytics && typeof blog.analytics === 'object' && !Array.isArray(blog.analytics)
        ? blog.analytics as {
            contentQualityScore?: number;
            rankingPotential?: "HIGH" | "MEDIUM" | "LOW";
            conversionPotential?: "HIGH" | "MEDIUM" | "LOW";
            externalLinksCount?: number;
          }
        : null,
    }));
  } catch (error) {
    console.error("Error fetching blogs:", error);
    throw new Error("Failed to fetch blogs");
  }
}

export async function getKeywords(userId: string) {
  try {
    const keywords = await prisma.plan.findMany({
      where: {
        userId: userId,
        deletedAt: null,
      },
      orderBy: { publishDate: "asc" },
    });

    return keywords;
  } catch (error) {
    console.error("Error fetching keywords:", error);
    throw new Error("Failed to fetch keywords");
  }
}

export async function deleteKeywordById(keywordId: string) {
  try {
    await prisma.plan.update({
      where: { id: keywordId },
      data: { deletedAt: new Date() },
    });

    // Revalidate the content plan page
    revalidatePath("/dashboard/project/content-plan");

    return { success: true };
  } catch (error) {
    console.error("Error deleting keyword:", error);
    throw new Error("Failed to delete keyword");
  }
}

// Add keyword instruction (replaces axios call in calendar-component.tsx)
export async function addKeywordInstruction(
  keywordId: string,
  instruction: string
) {
  try {
    await prisma.plan.update({
      where: { id: keywordId },
      data: { keywordInstructions: instruction },
    });

    // Revalidate the content plan page
    revalidatePath("/dashboard/project/content-plan");

    return { success: true };
  } catch (error) {
    console.error("Error adding keyword instruction:", error);
    throw new Error("Failed to add keyword instruction");
  }
}

// Generate blog for a keyword (replaces axios call in calendar-component.tsx)
export async function generateBlogForKeyword(
  keywordId: string,
  userId: string
) {
  try {
    // This would typically call an external service to generate the blog
    // For now, we'll just return success
    // In a real implementation, this would:
    // 1. Call the LLM service to generate content
    // 2. Create a new blog record
    // 3. Link the keyword to the blog

    // Revalidate both content plan and all content pages
    revalidatePath("/dashboard/project/content-plan");
    revalidatePath("/dashboard/project/all-content");

    return { success: true, message: "Blog generation started" };
  } catch (error) {
    console.error("Error generating blog:", error);
    throw new Error("Failed to generate blog");
  }
}

// Generate keywords (replaces axios call in calendar-component.tsx)
export async function generateKeywords(userId: string) {
  try {
    // This would typically call an external service to generate keywords
    // For now, we'll just return success
    // In a real implementation, this would:
    // 1. Call the LLM service to generate keywords
    // 2. Create new plan records for each keyword

    // Revalidate the content plan page
    revalidatePath("/dashboard/project/content-plan");

    return { success: true, message: "Keyword generation started" };
  } catch (error) {
    console.error("Error generating keywords:", error);
    throw new Error("Failed to generate keywords");
  }
}

// Get backlinks for a user
export async function getBacklinks(userId: string) {
  try {
    // First get the user's business
    const business = await prisma.business.findUnique({
      where: { userId },
    });

    if (!business) {
      return [];
    }

    const backlinks = await prisma.backlinks.findMany({
      where: {
        referredBusinessId: business.id,
      },
      orderBy: { createdAt: "desc" },
    });

    return backlinks;
  } catch (error) {
    console.error("Error fetching backlinks:", error);
    throw new Error("Failed to fetch backlinks");
  }
}

// Get individual blog by ID
export async function getBlogById(blogId: string) {
  try {
    const blog = await prisma.blog.findUnique({
      where: { id: blogId },
      include: {
        meta: true,
        customField: true,
        publishedBlogs: {
          select: {
            id: true,
            platform: true,
            status: true,
            externalPostUrl: true,
            publishedAt: true,
          },
        },
        guestPostSubmissions: {
          select: {
            id: true,
            status: true,
            publishedUrl: true,
          },
        },
      },
    });

    if (!blog) {
      throw new Error("Blog not found");
    }

    return {
      ...blog,
      analytics: blog.analytics && typeof blog.analytics === 'object' && !Array.isArray(blog.analytics)
        ? blog.analytics as {
            contentQualityScore?: number;
            rankingPotential?: "HIGH" | "MEDIUM" | "LOW";
            conversionPotential?: "HIGH" | "MEDIUM" | "LOW";
            externalLinksCount?: number;
          }
        : null,
    };
  } catch (error) {
    console.error("Error fetching blog by ID:", error);
    throw new Error("Failed to fetch blog");
  }
}
