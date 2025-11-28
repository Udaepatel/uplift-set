"use server";

import { prisma } from "@/config/db.config";

export async function getBusinessInfo(userId: string) {
  try {
    let business = await prisma.business.findUnique({
      where: { userId },
      include: {
        keywords: true,
        competitiveAdvantage: true,
        competitiors: true,
        currentRanking: true,
      },
    });

    if (!business) {
      console.log("No business record found, creating one for user:", userId);
      business = await prisma.business.create({
        data: {
          userId,
          businessName: "My Business",
          businessType: "Company",
          businessDescription: "Enter your business description",
          businessWebsiteUrl: "",
          defaultLocale: "en-US",
        },
        include: {
          keywords: true,
          competitiveAdvantage: true,
          competitiors: true,
          currentRanking: true,
        },
      });
    }

    return business;
  } catch (error) {
    console.error("Error fetching business info:", error);
    throw new Error("Failed to fetch business information");
  }
}

// Update basic business information
export async function updateBusinessBasicInfo(
  userId: string,
  businessName: string,
  businessType: string,
  businessDescription: string,
  businessWebsiteUrl: string
) {
  try {
    const business = await prisma.business.update({
      where: { userId },
      data: {
        businessName,
        businessType,
        businessDescription,
        businessWebsiteUrl,
        updatedAt: new Date(),
      },
    });

    return business;
  } catch (error) {
    console.error("Error updating business info:", error);
    throw new Error("Failed to update business information");
  }
}

// Add keyword
export async function addKeyword(
  userId: string,
  keyword: string,
  keywordType: "MUST_HAVE" | "NICE_TO_HAVE"
) {
  try {
    const business = await prisma.business.findUnique({
      where: { userId },
    });

    if (!business) {
      throw new Error("Business not found");
    }

    const newKeyword = await prisma.keywords.create({
      data: {
        keyword,
        keywordType,
        businessId: business.id,
      },
    });

    return newKeyword;
  } catch (error) {
    console.error("Error adding keyword:", error);
    throw new Error("Failed to add keyword");
  }
}

// Update keyword
export async function updateKeyword(
  keywordId: string,
  keyword: string,
  keywordType: "MUST_HAVE" | "NICE_TO_HAVE"
) {
  try {
    const updatedKeyword = await prisma.keywords.update({
      where: { id: keywordId },
      data: {
        keyword,
        keywordType,
        updatedAt: new Date(),
      },
    });

    return updatedKeyword;
  } catch (error) {
    console.error("Error updating keyword:", error);
    throw new Error("Failed to update keyword");
  }
}

// Delete keyword
export async function deleteKeyword(keywordId: string) {
  try {
    await prisma.keywords.delete({
      where: { id: keywordId },
    });

    return { success: true };
  } catch (error) {
    console.error("Error deleting keyword:", error);
    throw new Error("Failed to delete keyword");
  }
}

// Update competitive advantages
export async function updateCompetitiveAdvantages(
  userId: string,
  advantages: string[]
) {
  try {
    const business = await prisma.business.findUnique({
      where: { userId },
    });

    if (!business) {
      throw new Error("Business not found");
    }

    // Delete existing advantages and create new ones
    await prisma.competitiveAdvantage.deleteMany({
      where: { businessId: business.id },
    });

    const newAdvantages = await prisma.competitiveAdvantage.create({
      data: {
        advantage: advantages,
        businessId: business.id,
      },
    });

    return newAdvantages;
  } catch (error) {
    console.error("Error updating competitive advantages:", error);
    throw new Error("Failed to update competitive advantages");
  }
}

// Add competitor
export async function addCompetitor(userId: string, name: string, url: string) {
  try {
    const business = await prisma.business.findUnique({
      where: { userId },
    });

    if (!business) {
      throw new Error("Business not found");
    }

    const competitor = await prisma.competitors.create({
      data: {
        name,
        url,
        businessId: business.id,
      },
    });

    return competitor;
  } catch (error) {
    console.error("Error adding competitor:", error);
    throw new Error("Failed to add competitor");
  }
}

// Update competitor
export async function updateCompetitor(
  competitorId: string,
  name: string,
  url: string
) {
  try {
    const competitor = await prisma.competitors.update({
      where: { id: competitorId },
      data: {
        name,
        url,
        updatedAt: new Date(),
      },
    });

    return competitor;
  } catch (error) {
    console.error("Error updating competitor:", error);
    throw new Error("Failed to update competitor");
  }
}

// Delete competitor
export async function deleteCompetitor(competitorId: string) {
  try {
    await prisma.competitors.delete({
      where: { id: competitorId },
    });

    return { success: true };
  } catch (error) {
    console.error("Error deleting competitor:", error);
    throw new Error("Failed to delete competitor");
  }
}

// Add current ranking
export async function addCurrentRanking(
  userId: string,
  website: string,
  ranking: string
) {
  try {
    const business = await prisma.business.findUnique({
      where: { userId },
    });

    if (!business) {
      throw new Error("Business not found");
    }

    const rankingData = await prisma.currentRanking.create({
      data: {
        website,
        ranking,
        businessId: business.id,
      },
    });

    return rankingData;
  } catch (error) {
    console.error("Error adding current ranking:", error);
    throw new Error("Failed to add current ranking");
  }
}

// Update current ranking
export async function updateCurrentRanking(
  rankingId: string,
  website: string,
  ranking: string
) {
  try {
    const rankingData = await prisma.currentRanking.update({
      where: { id: rankingId },
      data: {
        website,
        ranking,
        updatedAt: new Date(),
      },
    });

    return rankingData;
  } catch (error) {
    console.error("Error updating current ranking:", error);
    throw new Error("Failed to update current ranking");
  }
}

// Delete current ranking
export async function deleteCurrentRanking(rankingId: string) {
  try {
    await prisma.currentRanking.delete({
      where: { id: rankingId },
    });

    return { success: true };
  } catch (error) {
    console.error("Error deleting current ranking:", error);
    throw new Error("Failed to delete current ranking");
  }
}

export async function updateDefaultLocale(userId: string, defaultLocale: string) {
  try {
    console.log("updateDefaultLocale called with:", { userId, defaultLocale });

    if (!userId || !defaultLocale) {
      throw new Error("userId and defaultLocale are required");
    }

    const SUPPORTED_LOCALES = [
      "en-US", "en-CA", "en-GB", "en-AU",
      "fr-FR", "fr-CA",
      "es-ES", "es-MX", "es-AR",
      "de-DE", "zh-CN", "ja-JP", "pt-BR", "pt-PT",
      "it-IT", "ru-RU", "ar-SA", "hi-IN", "nl-NL", "ko-KR"
    ];

    const validLocale = SUPPORTED_LOCALES.includes(defaultLocale) ? defaultLocale : "en-US";
    console.log("Valid locale:", validLocale);

    const existingBusiness = await prisma.business.findUnique({
      where: { userId },
      select: { id: true, userId: true },
    });

    if (!existingBusiness) {
      throw new Error(`Business not found for userId: ${userId}`);
    }

    console.log("Updating business:", existingBusiness.id);

    const business = await prisma.business.update({
      where: { userId },
      data: {
        defaultLocale: validLocale,
      },
    });

    console.log("Business updated successfully:", {
      id: business.id,
      defaultLocale: business.defaultLocale,
    });

    return business;
  } catch (error: any) {
    console.error("Error updating default locale:", {
      error: error?.message,
      stack: error?.stack,
      userId,
      defaultLocale,
    });
    throw new Error(`Failed to update default locale: ${error?.message || "Unknown error"}`);
  }
}
