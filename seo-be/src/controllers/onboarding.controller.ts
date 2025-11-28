import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { inngest } from "../inngest/client";
import { executeLLM } from "../llm/index.llm";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import {
  ONBOARDING,
  ONBOARDING_WITH_WEBSITE,
} from "../validators/user.validations";

export async function OnboardingCompleted(req: Request, res: Response) {
  try {
    const body = req.body;

    const payload = ONBOARDING.parse(body);

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
    });

    if (!user) {
      return sendError(res, "Unauthorized access", 401);
    }

    await prisma.user.update({
      where: {
        id: payload.userId,
      },
      data: {
        onboarding: true,
      },
    });

    return sendSuccess(res, null, "Onboarding completed successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to complete onboarding", 500, error);
  }
}

export async function completeOnboardingWithWebsite(
  req: Request,
  res: Response
) {
  try {
    const body = req.body;
    const payload = ONBOARDING_WITH_WEBSITE.parse(body);

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      return sendError(res, "User not found", 404);
    }

    // Check if onboarding already completed
    if (user.onboarding) {
      return sendError(res, "Onboarding already completed", 400);
    }

    // Check if business already exists
    const existingBusiness = await prisma.business.findUnique({
      where: { userId: payload.userId },
    });

    if (existingBusiness) {
      return sendError(res, "Business already exists for this user", 400);
    }

    // Execute LLM to scrape and extract all data
    // This will create the business with all extracted information
    // NOTE: Keywords and competitors are extracted by LLM only (no DataForSEO validation for faster onboarding)
    // Rankings are still fetched from DataForSEO for accuracy
    try {
      console.log(
        `🔄 Starting LLM analysis for user ${payload.userId}, website: ${payload.websiteUrl}`
      );
      await executeLLM(payload.websiteUrl, payload.userId);
      console.log(`✅ LLM analysis completed for user ${payload.userId}`);
    } catch (llmError: any) {
      console.error(
        `❌ LLM analysis failed for user ${payload.userId}:`,
        llmError
      );
      return sendError(
        res,
        "Failed to analyze website. Please try again or contact support if the issue persists.",
        500,
        llmError
      );
    }

    // Verify business was created successfully
    const business = await prisma.business.findUnique({
      where: { userId: payload.userId },
    });

    if (!business) {
      console.error(
        `❌ Business was not created after LLM analysis for user ${payload.userId}`
      );
      return sendError(
        res,
        "Failed to create business profile. Please try again or contact support.",
        500
      );
    }

    console.log(
      `✅ Business created successfully for user ${payload.userId}: ${business.id}`
    );

    // 🆕 Trigger sitemap discovery in the background (non-blocking)
    try {
      await inngest.send({
        name: "sitemap/discover",
        data: {
          userId: payload.userId,
          websiteUrl: payload.websiteUrl,
        },
      });
      console.log(
        `✅ Sitemap discovery triggered in background for user ${payload.userId}`
      );
    } catch (sitemapError) {
      // Don't fail onboarding if sitemap task fails to start
      console.error(
        "⚠️ Failed to trigger sitemap discovery task:",
        sitemapError
      );
    }

    // Mark onboarding as complete
    await prisma.user.update({
      where: { id: payload.userId },
      data: {
        onboarding: true,
      },
    });

    // 🆕 Trigger keyword plan generation in the background
    // This will generate the initial 30-day keyword plan automatically
    // Business is already verified above, so we can proceed
    try {
      if (business) {
        // Mark keyword generation as pending
        await prisma.user.update({
          where: { id: payload.userId },
          data: {
            keywordGenerationStatus: "pending",
            keywordGenerationStartedAt: null,
            keywordGenerationCompletedAt: null,
          },
        });

        // Trigger keyword generation in background
        await inngest.send({
          name: "keywords/generate",
          data: {
            userId: payload.userId,
          },
        });

        console.log(
          `✅ Onboarding complete. Keyword generation started for user ${payload.userId}`
        );

        // 🆕 Generate sample blog for user to demonstrate the feature
        try {
          const today = new Date();
          const publishDate =
            today.toISOString().split("T")[0] ||
            today.toISOString().substring(0, 10);
          const publishTime = "08:00";

          // Create a sample keyword based on business information
          const sampleKeyword = business.businessName
            ? `Welcome to ${business.businessName}`
            : business.businessType
            ? `Getting Started with ${business.businessType}`
            : "Welcome to Our Business";

          // Create sample keyword in Plan table
          const sampleKeywordPlan = await prisma.plan.create({
            data: {
              userId: payload.userId,
              keyword: sampleKeyword,
              publishDate: publishDate,
              publishTime: publishTime,
              keywordDiffculty: "10",
              keywordSearchVolume: "100",
              keywordCategory: "informational",
              keywordIntent: "informational",
              isUsed: false,
            },
          });

          console.log(
            `✅ Sample keyword created for user ${payload.userId}: ${sampleKeyword}`
          );

          // Trigger blog generation with the sample keyword
          await inngest.send({
            name: "blog/generate",
            data: {
              userId: payload.userId,
              keywordId: sampleKeywordPlan.id,
              businessId: business.id,
            },
          });

          console.log(
            `✅ Sample blog generation triggered for user ${payload.userId}`
          );
        } catch (sampleBlogError) {
          // Don't fail onboarding if sample blog generation fails
          console.error(
            "⚠️ Failed to generate sample blog after onboarding:",
            sampleBlogError
          );
          // Continue with successful onboarding response
        }
      } else {
        console.warn(
          `⚠️ Business not found for user ${payload.userId}, skipping keyword generation`
        );
      }
    } catch (keywordError) {
      // Don't fail onboarding if keyword generation fails to start
      console.error(
        "❌ Failed to start keyword generation after onboarding:",
        keywordError
      );
      // Continue with successful onboarding response
    }

    return sendSuccess(
      res,
      { websiteUrl: payload.websiteUrl },
      "Onboarding completed successfully. All business information has been extracted and saved. Keyword plan generation has been started."
    );
  } catch (error) {
    console.error("Onboarding error:", error);

    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to complete onboarding", 500, error);
  }
}
