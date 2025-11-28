"use server";

import { prisma } from "@/config/db.config";

export async function testDatabaseConnection() {
  try {
    // Test basic database connection
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log("Database connection test result:", result);
    return { success: true, result };
  } catch (error) {
    console.error("Database connection test failed:", error);
    return { success: false, error: error.message };
  }
}

export async function testBusinessTable() {
  try {
    // Test if business table exists and is accessible
    const count = await prisma.business.count();
    console.log("Business table count:", count);
    return { success: true, count };
  } catch (error) {
    console.error("Business table test failed:", error);
    return { success: false, error: error.message };
  }
}

export async function testWordPressTable() {
  try {
    // Test if WordPress integration table exists and is accessible
    const count = await prisma.wordPressintegration.count();
    console.log("WordPress integration table count:", count);
    return { success: true, count };
  } catch (error) {
    console.error("WordPress integration table test failed:", error);
    return { success: false, error: error.message };
  }
}
