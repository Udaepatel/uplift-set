"use server";

import { prisma } from "@/config/db.config";

export async function getWordPressInfo(userId: string) {
  try {
    console.log("Fetching WordPress integration for user:", userId);
    const integration = await prisma.wordPressintegration.findUnique({
      where: {
        userId: userId,
      },
    });

    console.log("WordPress integration found:", integration);
    return integration;
  } catch (error) {
    console.error("Error fetching WordPress integration:", error);
    throw new Error("Failed to fetch WordPress integration");
  }
}

export async function createOrUpdateWordPressIntegration(
  userId: string,
  websiteUrl: string,
  username: string,
  appPassword: string
) {
  try {
    const integration = await prisma.wordPressintegration.upsert({
      where: {
        userId: userId,
      },
      update: {
        websiteUrl,
        username,
        app_password: appPassword,
        updatedAt: new Date(),
      },
      create: {
        userId,
        websiteUrl,
        username,
        app_password: appPassword,
      },
    });

    return integration;
  } catch (error) {
    console.log(error);
    throw new Error("Failed to save WordPress integration");
  }
}

export async function deleteWordPressIntegration(userId: string) {
  try {
    await prisma.wordPressintegration.delete({
      where: {
        userId: userId,
      },
    });

    return { success: true };
  } catch (error) {
    console.log(error);
    throw new Error("Failed to delete WordPress integration");
  }
}
