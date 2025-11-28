"use server";

import { prisma } from "@/config/db.config";
import { BASE_BACKEND_URL } from "@/lib/constants";

export async function getSitemapUrls(userId: string) {
  try {
    const sitemap = await prisma.sitemapUrls.findFirst({
      where: { userId },
    });

    if (!sitemap) return [];

    return sitemap.urls as string[];
  } catch (error) {
    console.error("Error fetching sitemap:", error);
    throw new Error("Failed to fetch sitemap");
  }
}

export async function updateSitemapUrl(userId: string, websiteUrl: string) {
  try {
    const response = await fetch(`${BASE_BACKEND_URL}/api/v1/business/get-sitemap-url`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        websiteUrl,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Failed to update sitemap");
    }

    const data = await response.json();
    return {
      success: true,
      message: data.message || "Sitemap updated successfully",
      discoveredSitemapUrl: data.data?.discoveredSitemapUrl,
      totalUrls: data.data?.totalUrls || 0,
    };
  } catch (error: any) {
    console.error("Error updating sitemap:", error);
    throw new Error(error.message || "Failed to update sitemap");
  }
}
