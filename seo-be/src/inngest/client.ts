import { PublishStatus } from "@prisma/client";
import { Inngest } from "inngest";
import { prisma } from "../config/db.config";
import { updateBlogUrl } from "../config/pinecone.config";
import { generateBlogFromKeywordLLM } from "../llm/keywords/generate-blog-from-keyword";
import { generateKeywordLLM } from "../llm/keywords/keyword.llm";
import { BrandAnalysisService } from "../services/brand-analysis.service";
import { ExternalBacklinksService } from "../services/external-backlinks.service";
import { PublishingService } from "../services/publishing.service";

export const inngest = new Inngest({
  id: "seo-be",

  isDev:
    process.env.NODE_ENV === "development" ||
    process.env.INNGEST_DEV === "true",
});

export const generateKeywordsTask = inngest.createFunction(
  { id: "generate-keywords" },
  { event: "keywords/generate" },
  async ({ event, step }) => {
    const { userId } = event.data;

    return await step.run("generate-keywords", async () => {
      try {
        console.log(`🔄 Starting keyword generation for user ${userId}`);

        // 🆕 FIX: Check current status before processing (prevent race conditions)
        const currentUser = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            keywordGenerationStatus: true,
            keywordGenerationStartedAt: true,
          },
        });

        // Skip if status is not pending or processing
        // This prevents re-processing when:
        // - Status was reset to 'idle'
        // - Already completed
        // - Already failed
        // - Another instance is processing
        if (
          currentUser?.keywordGenerationStatus !== "pending" &&
          currentUser?.keywordGenerationStatus !== "processing"
        ) {
          console.log(
            `⏭️ Skipping keyword generation for user ${userId} - status is "${currentUser?.keywordGenerationStatus}" (expected: pending or processing)`
          );
          return {
            success: false,
            cancelled: true,
            message: `Skipped - status is ${currentUser?.keywordGenerationStatus}`,
            userId: userId,
          };
        }

        // 🆕 FIX: Atomic update - Only update if status is still pending/processing
        // This prevents race conditions if multiple events are queued
        const updatedUser = await prisma.user.updateMany({
          where: {
            id: userId,
            keywordGenerationStatus: {
              in: ["pending", "processing"], // Only update if still in these states
            },
          },
          data: {
            keywordGenerationStatus: "processing",
            keywordGenerationStartedAt: new Date(),
          },
        });

        // If no rows were updated, another instance already started processing
        if (updatedUser.count === 0) {
          console.log(
            `⏭️ Skipping keyword generation for user ${userId} - another instance is already processing`
          );
          return {
            success: false,
            cancelled: true,
            message: "Another instance is already processing",
            userId: userId,
          };
        }

        const businessInfo = await prisma.business.findUnique({
          where: {
            userId: userId,
          },
          include: {
            keywords: true,
            competitiors: true,
            competitiveAdvantage: true,
            currentRanking: true,
            websiteAnalysis: {
              include: {
                coreServices: true,
              },
            },
          },
        });

        if (!businessInfo) {
          console.error(`❌ Business not found for user ${userId}`);

          // 🆕 NEW: Mark user's keyword generation as failed
          await prisma.user.update({
            where: { id: userId },
            data: {
              keywordGenerationStatus: "failed",
              keywordGenerationCompletedAt: new Date(),
            },
          });

          throw new Error("Business not found");
        }

        const lastKeywords = await prisma.plan.findMany({
          where: {
            userId: userId,
          },
          orderBy: {
            publishDate: "desc",
          },
          take: 30,
        });

        console.log(
          `📝 Generating new keywords for user ${userId} using DataForSEO-first approach...`
        );

        // 🚀 Use DataForSEO-first approach (real keyword data with metrics)
        const result = await generateKeywordLLM(
          JSON.stringify(businessInfo),
          userId,
          JSON.stringify(lastKeywords) // Pass previous keywords for ongoing generation
        );

        // 🆕 NEW: Mark user's keyword generation as completed
        await prisma.user.update({
          where: { id: userId },
          data: {
            keywordGenerationStatus: "completed",
            keywordGenerationCompletedAt: new Date(),
          },
        });

        console.log(`✅ Keyword generation completed for user ${userId}`);

        return {
          success: true,
          message: result || "Keywords generated successfully",
          userId: userId,
          completedAt: new Date(),
        };
      } catch (error) {
        console.error(
          `❌ Error generating keywords for user ${userId}:`,
          error
        );

        // 🆕 NEW: Mark user's keyword generation as failed
        await prisma.user.update({
          where: { id: userId },
          data: {
            keywordGenerationStatus: "failed",
            keywordGenerationCompletedAt: new Date(),
          },
        });

        throw error;
      }
    });
  }
);

export const generateBlogTask = inngest.createFunction(
  { id: "generate-blog" },
  { event: "blog/generate" },
  async ({ event, step }) => {
    const { userId, keywordId, businessId } = event.data;

    return await step.run("generate-blog", async () => {
      try {
        const keywordInfo = await prisma.plan.findUnique({
          where: {
            id: keywordId,
          },
        });

        if (!keywordInfo) {
          throw new Error("Keyword not found");
        }

        const businessInfo = await prisma.business.findUnique({
          where: {
            userId: userId,
          },
          include: {
            keywords: true,
            competitiveAdvantage: true,
            competitiors: true,
            currentRanking: true,
            User: true,
            BrandAnalysis: true,
          },
        });

        if (!businessInfo) {
          throw new Error("Business not found");
        }

        const selectedBlogImage = await prisma.blogImage.findFirst({
          where: {
            businessId: businessInfo.id,
            isSelected: true,
          },
        });

        const brandData = businessInfo.BrandAnalysis
          ? {
              primaryColors: businessInfo.BrandAnalysis.primaryColors,
              secondaryColors: businessInfo.BrandAnalysis.secondaryColors,
              fontFamily: businessInfo.BrandAnalysis.fontFamily,
              logoUrl: businessInfo.BrandAnalysis.logoUrl,
              logoAltText: businessInfo.BrandAnalysis.logoAltText,
              selectedBlogImageUrl: selectedBlogImage?.imageUrl || null,
            }
          : null;

        const { validateLocaleCode, languageToDefaultLocale } = await import(
          "../utils/language.utils"
        );

        let localeCode = "en-US";
        if (businessInfo.defaultLocale) {
          localeCode = validateLocaleCode(businessInfo.defaultLocale);
        } else if (businessInfo.defaultLanguage) {
          const businessCountry = businessInfo.businessCountry?.toUpperCase();
          localeCode = languageToDefaultLocale(
            businessInfo.defaultLanguage,
            businessCountry
          );
        }

        const validLocale = validateLocaleCode(localeCode);

        const blog = await generateBlogFromKeywordLLM(
          JSON.stringify(businessInfo),
          JSON.stringify(keywordInfo),
          userId,
          businessId,
          {
            businessCity: businessInfo.businessCity || "",
            businessState: businessInfo.businessState || "",
            businessCountry: businessInfo.businessCountry || "",
            businessAddress: businessInfo.businessAddress || "",
          },
          brandData,
          validLocale
        );

        console.log(
          `ℹ️ Keyword tracking will be handled by blog controller after blog creation`
        );

        return {
          success: true,
          message: "Blog generated successfully",
          data: blog,
        };
      } catch (error) {
        console.error("Error generating blog:", error);
        throw error;
      }
    });
  }
);

export const dailyBlogScheduler = inngest.createFunction(
  { id: "daily-blog-scheduler" },
  { cron: "0 0 * * *" }, // Runs at 12:00 AM daily (UTC)
  async ({ step }) => {
    return await step.run("schedule-daily-blogs", async () => {
      try {
        console.log("🕛 Starting daily blog generation for all users...");

        const today = new Date().toISOString().split("T")[0];

        const usersWithKeywords = await prisma.plan.findMany({
          where: {
            publishDate: today,
            deletedAt: null,
          },
          select: {
            id: true,
            userId: true,
            keyword: true,
            publishTime: true,
          },
          distinct: ["userId"],
        });

        if (usersWithKeywords.length === 0) {
          console.log("📝 No users have keywords scheduled for today");
          return {
            message: "No blogs to generate today",
            count: 0,
            date: today,
          };
        }

        console.log(
          `📊 Found ${usersWithKeywords.length} users with keywords for today`
        );

        const results = [];

        for (const userKeyword of usersWithKeywords) {
          try {
            // Get user's business info
            const businessInfo = await prisma.business.findUnique({
              where: { userId: userKeyword.userId },
              select: {
                id: true,
              },
            });

            if (!businessInfo) {
              console.warn(
                `⚠️ No business found for user ${userKeyword.userId}`
              );
              results.push({
                userId: userKeyword.userId,
                status: "no_business",
              });
              continue;
            }

            await inngest.send({
              name: "blog/generate",
              data: {
                userId: userKeyword.userId,
                keywordId: userKeyword.id,
                businessId: businessInfo.id,
                scheduledTime: userKeyword.publishTime,
              },
            });

            results.push({
              userId: userKeyword.userId,
              status: "scheduled",
              keywordId: userKeyword.id,
            });

            console.log(
              `✅ Scheduled blog generation for user ${userKeyword.userId}`
            );

            // Small delay between users to prevent memory buildup
            await new Promise((resolve) => setTimeout(resolve, 1000));
          } catch (error: any) {
            console.error(
              `❌ Error scheduling blog for user ${userKeyword.userId}:`,
              error
            );
            results.push({
              userId: userKeyword.userId,
              status: "error",
              error: error.message,
            });
          }
        }

        const successful = results.filter(
          (r) => r.status === "scheduled"
        ).length;
        const failed = results.filter((r) => r.status === "error").length;

        console.log(
          `✅ Daily scheduling complete: ${successful} scheduled, ${failed} failed`
        );

        return {
          message: "Daily blog generation scheduled",
          date: today,
          totalUsers: usersWithKeywords.length,
          successful,
          failed,
          results,
        };
      } catch (error) {
        console.error("❌ Error in daily blog scheduler:", error);
        throw error;
      }
    });
  }
);

export const brandAnalysisTask = inngest.createFunction(
  { id: "brand-analysis" },
  { event: "brand/analyze" },
  async ({ event, step }) => {
    const { businessId, websiteUrl, userId } = event.data;

    // Step 1: Brand Analysis
    const brandData = await step.run("analyze-brand", async () => {
      try {
        console.log(`🔄 Starting brand analysis for business ${businessId}`);

        const existingAnalysis = await prisma.brandAnalysis.findUnique({
          where: { businessId },
        });

        if (existingAnalysis) {
          console.log(
            `✅ Brand analysis already exists for business ${businessId}`
          );
          return existingAnalysis;
        }

        const brandAnalysis = new BrandAnalysisService();
        const analyzedBrand = await brandAnalysis.analyzeBrand(websiteUrl);

        const brandData = await prisma.brandAnalysis.create({
          data: {
            businessId,
            primaryColors: analyzedBrand.primaryColors,
            secondaryColors: analyzedBrand.secondaryColors,
            fontFamily: analyzedBrand.fontFamily,
            logoUrl: analyzedBrand.logoUrl,
            logoAltText: analyzedBrand.logoAltText,
            faviconUrl: analyzedBrand.faviconUrl,
            lastAnalyzed: new Date(),
            analysisVersion: "3.0",
          },
        });

        if (analyzedBrand.blogImages && analyzedBrand.blogImages.length > 0) {
          try {
            await prisma.blogImage.deleteMany({
              where: { businessId },
            });

            await prisma.blogImage.createMany({
              data: analyzedBrand.blogImages.map((img) => ({
                businessId,
                imageUrl: img.url,
                imageAlt: img.alt,
                blogUrl: img.blogUrl,
                blogTitle: img.blogTitle,
                imageType: img.type,
                width: img.width,
                height: img.height,
              })),
            });

            console.log(`✅ Saved ${analyzedBrand.blogImages.length} blog images for business ${businessId}`);
          } catch (error) {
            console.error("❌ Failed to save blog images:", error);
          }
        }

        console.log(`✅ Brand analysis completed for business ${businessId}`);
        console.log(
          `   - Extracted ${brandData.primaryColors.length} primary colors`
        );
        console.log(`   - Logo URL: ${brandData.logoUrl || "not found"}`);
        console.log(`   - Favicon URL: ${brandData.faviconUrl || "not found"}`);
        return brandData;
      } catch (error) {
        console.error("❌ Brand analysis failed:", error);

        // Save error state to database
        const errorBrandData = await prisma.brandAnalysis.create({
          data: {
            businessId,
            primaryColors: ["#000000", "#ffffff", "#007bff"],
            secondaryColors: ["#6c757d", "#28a745", "#dc3545"],
            fontFamily: "Arial, sans-serif",
            logoUrl: null,
            logoAltText: null,
            faviconUrl: null,
            lastAnalyzed: new Date(),
            analysisVersion: "3.0-error",
          },
        });

        throw error;
      }
    });

    console.log(`✅ Brand analysis completed for business ${businessId}`);

    return {
      success: true,
      message: "Brand analysis completed successfully",
      businessId,
      brandData: {
        primaryColors: brandData.primaryColors,
        secondaryColors: brandData.secondaryColors,
        fontFamily: brandData.fontFamily,
        logoUrl: brandData.logoUrl,
        logoAltText: brandData.logoAltText,
        faviconUrl: brandData.faviconUrl,
      },
    };
  }
);

export const autoPublishBlogTask = inngest.createFunction(
  { id: "auto-publish-blog" },
  { event: "publishing/auto-publish" },
  async ({ event, step }) => {
    const { blogId } = event.data;

    return await step.run("auto-publish-blog", async () => {
      try {
        console.log(`🔄 Starting auto-publish for blog ${blogId}`);

        // Fetch blog with all related data
        const blog = await prisma.blog.findUnique({
          where: { id: blogId },
          include: {
            meta: true,
            customField: true,
            user: true,
          },
        });

        if (!blog) {
          throw new Error(`Blog ${blogId} not found`);
        }

        // Use blog.userId (database User ID) instead of event userId
        // Get all active integrations with auto-publish enabled
        // Note: autoPublish must be explicitly true (not null or false)
        const integrations = await prisma.publishingIntegration.findMany({
          where: {
            userId: blog.userId, // Use database User ID from blog
            isActive: true,
            autoPublish: true, // Only match integrations where autoPublish is explicitly true
          },
          include: {
            wordpressOAuthToken: true,
            shopifyOAuthToken: true,
            webflowOAuthToken: true,
          },
        });

        if (integrations.length === 0) {
          console.log(
            `ℹ️ No auto-publish integrations found for user ${blog.userId}`
          );
          return {
            success: true,
            message: "No auto-publish integrations configured",
            publishedCount: 0,
          };
        }

        console.log(
          `📤 Publishing blog ${blogId} to ${integrations.length} platform(s)`
        );

        // Prepare blog data
        const blogData = {
          id: blog.id,
          title: blog.title,
          content: blog.content,
          excerpt: blog.excerpt,
          slug: blog.slug,
          featured_media: blog.featured_media,
          status: blog.status === "PUBLISH" ? "publish" : "draft",
          userId: blog.userId,
          meta: blog.meta
            ? {
                seo_title: blog.meta.seo_title,
                seo_description: blog.meta.seo_description,
                focus_keyword: blog.meta.focus_keyword,
                keywords: blog.meta.keywords,
              }
            : undefined,
          custom_fields: blog.customField
            ? {
                reading_time: blog.customField.reading_time,
                rating: blog.customField.rating,
              }
            : undefined,
          categories: blog.categories,
          tags: blog.tags,
        };

        const publishingService = new PublishingService();
        const results = [];

        // Publish to each integration
        for (const integration of integrations) {
          try {
            // Create or update PublishedBlog record
            let publishedBlog = await prisma.publishedBlog.findUnique({
              where: {
                blogId_integrationId: {
                  blogId: blog.id,
                  integrationId: integration.id,
                },
              },
            });

            if (!publishedBlog) {
              publishedBlog = await prisma.publishedBlog.create({
                data: {
                  blogId: blog.id,
                  integrationId: integration.id,
                  platform: integration.platform,
                  status: PublishStatus.PUBLISHING,
                },
              });
            } else {
              await prisma.publishedBlog.update({
                where: { id: publishedBlog.id },
                data: { status: PublishStatus.PUBLISHING },
              });
            }

            // Publish to platform
            const publishResult = await publishingService.publishBlogWithRetry(
              blogData,
              integration as any
            );

            // Update PublishedBlog record
            await prisma.publishedBlog.update({
              where: { id: publishedBlog.id },
              data: {
                status: publishResult.success
                  ? PublishStatus.PUBLISHED
                  : PublishStatus.FAILED,
                externalPostId: publishResult.postId,
                externalPostUrl: publishResult.postUrl,
                publishStatus: publishResult.status,
                lastError: publishResult.error,
                lastSyncedAt: new Date(),
                publishedAt: publishResult.success ? new Date() : null,
                platformResponse: publishResult.platformResponse,
                retryCount: publishResult.success
                  ? 0
                  : publishedBlog.retryCount + 1,
              },
            });

            // Update blog URL in Pinecone only when successfully published
            if (publishResult.success && publishResult.postUrl) {
              try {
                await updateBlogUrl(blog.id, publishResult.postUrl);
                console.log(`✅ Updated blog ${blog.id} URL in Pinecone: ${publishResult.postUrl}`);
              } catch (error) {
                console.error(`❌ Failed to update blog URL in Pinecone:`, error);
                // Don't fail the publish if Pinecone update fails
              }
            }

            results.push({
              integrationId: integration.id,
              platform: integration.platform,
              success: publishResult.success,
              postId: publishResult.postId,
              postUrl: publishResult.postUrl,
              error: publishResult.error,
            });

            console.log(
              `✅ Published to ${integration.platform}: ${
                publishResult.success ? "Success" : "Failed"
              }`
            );
          } catch (error: any) {
            console.error(
              `❌ Error publishing to integration ${integration.id}:`,
              error
            );
            results.push({
              integrationId: integration.id,
              platform: integration.platform,
              success: false,
              error: error.message,
            });
          }
        }

        const successCount = results.filter((r) => r.success).length;

        console.log(
          `✅ Auto-publish completed: ${successCount}/${results.length} successful`
        );

        return {
          success: true,
          message: `Published to ${successCount}/${results.length} platforms`,
          results,
          publishedCount: successCount,
        };
      } catch (error: any) {
        console.error(`❌ Error in auto-publish task:`, error);
        throw error;
      }
    });
  }
);

/**
 * Scheduled task to sync external backlinks daily
 */
export const syncExternalBacklinksTask = inngest.createFunction(
  { id: "sync-external-backlinks" },
  {
    cron: "0 4 * * *", // Daily at 4 AM (moved from 2 AM to avoid conflicts)
  },
  async ({ step }) => {
    return await step.run("sync-all-businesses", async () => {
      try {
        console.log("🔄 Starting daily external backlinks sync...");

        // Get all businesses with backlinkEnabled = true
        const businesses = await prisma.business.findMany({
          where: {
            User: {
              backlinkEnabled: true,
            },
          },
          include: {
            User: true,
          },
        });

        console.log(
          `📊 Found ${businesses.length} businesses with backlinks enabled`
        );

        if (businesses.length === 0) {
          return {
            success: true,
            message: "No businesses with backlinks enabled",
            synced: 0,
            total: 0,
          };
        }

        const service = new ExternalBacklinksService();
        const results = [];

        for (const business of businesses) {
          try {
            const result = await service.syncBacklinksForBusiness(
              business.id,
              business.businessWebsiteUrl
            );
            results.push({
              businessId: business.id,
              businessName: business.businessName,
              success: result.success,
              backlinksCount: result.backlinksCount,
            });
          } catch (error: any) {
            console.error(
              `❌ Failed to sync backlinks for business ${business.id}:`,
              error
            );
            results.push({
              businessId: business.id,
              businessName: business.businessName,
              success: false,
              error: error.message,
            });
          }

          // Add delay between businesses to respect rate limits (except for the last one)
          if (businesses.indexOf(business) < businesses.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 5000)); // 5 seconds
            console.log(`⏳ Waiting 5 seconds before next business...`);
          }
        }

        const successCount = results.filter((r) => r.success).length;

        console.log(
          `✅ Daily backlinks sync completed: ${successCount}/${results.length} successful`
        );

        return {
          success: true,
          message: `Synced ${successCount}/${results.length} businesses`,
          synced: successCount,
          total: results.length,
          results,
        };
      } catch (error: any) {
        console.error("❌ Error in daily backlinks sync:", error);
        throw error;
      }
    });
  }
);

/**
 * Manual sync triggered by user
 */
export const manualSyncBacklinksTask = inngest.createFunction(
  { id: "manual-sync-backlinks" },
  { event: "backlinks/manual-sync" },
  async ({ event, step }) => {
    const { businessId, targetDomain } = event.data;

    return await step.run("sync-backlinks", async () => {
      try {
        console.log(
          `🔄 Starting manual backlink sync for business ${businessId}`
        );

        if (!businessId) {
          throw new Error("businessId is required");
        }

        // Get business to find target domain
        const business = await prisma.business.findUnique({
          where: { id: businessId },
        });

        if (!business) {
          throw new Error(`Business ${businessId} not found`);
        }

        const domain = targetDomain || business.businessWebsiteUrl;

        const service = new ExternalBacklinksService();
        const result = await service.syncBacklinksForBusiness(
          businessId,
          domain
        );

        console.log(
          `✅ Manual backlink sync completed for business ${businessId}`
        );

        return result;
      } catch (error: any) {
        console.error(`❌ Error in manual backlink sync:`, error);
        throw error;
      }
    });
  }
);

// ============================================
// Guest Posting Automation Tasks
// ============================================

/**
 * Send pitch email task
 * Triggered when user wants to send a pitch email
 */
export const sendPitchEmailTask = inngest.createFunction(
  { id: "send-pitch-email" },
  { event: "guest-posting/send-pitch" },
  async ({ event, step }) => {
    const { submissionId, userId } = event.data;

    return await step.run("send-pitch-email", async () => {
      try {
        console.log(`📧 Sending pitch email for submission ${submissionId}`);

        // Import here to avoid circular dependencies
        const { EmailService } = await import("../services/email.service");
        const emailService = new EmailService();

        // Get submission with all related data
        const submission = await prisma.guestPostSubmission.findUnique({
          where: { id: submissionId },
          include: {
            publisher: true,
            blog: true,
            campaign: {
              include: {
                business: true,
              },
            },
          },
        });

        if (!submission) {
          throw new Error(`Submission ${submissionId} not found`);
        }

        if (!submission.publisher.contactEmail) {
          throw new Error("Publisher contact email is required");
        }

        if (!submission.pitchEmail) {
          throw new Error("Pitch email content is required");
        }

        // Generate subject
        const subject = `Guest Post Pitch: ${submission.title}`;

        // Send email
        const result = await emailService.sendPitchEmail(
          submissionId,
          submission.publisher.contactEmail,
          subject,
          submission.pitchEmail.replace(/\n/g, "<br>"),
          submission.pitchEmail
        );

        if (!result.success) {
          throw new Error(result.error || "Failed to send email");
        }

        console.log(`✅ Pitch email sent for submission ${submissionId}`);

        return {
          success: true,
          emailId: result.emailId,
          submissionId: submissionId,
        };
      } catch (error: any) {
        console.error(`❌ Error sending pitch email:`, error);
        throw error;
      }
    });
  }
);

/**
 * Check email replies task (runs every 6 hours)
 * Monitors for email replies and updates submission status
 */
export const checkEmailRepliesTask = inngest.createFunction(
  { id: "check-email-replies" },
  { cron: "0 */6 * * *" }, // Every 6 hours
  async ({ step }) => {
    return await step.run("check-email-replies", async () => {
      try {
        console.log("📬 Checking for email replies...");

        // Get all submissions with email sent but no reply yet
        const submissions = await prisma.guestPostSubmission.findMany({
          where: {
            status: "PITCHED",
            emailSentAt: {
              not: null,
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
            emailRepliedAt: null,
          },
          include: {
            publisher: true,
          },
          take: 50, // Process 50 at a time
        });

        // Import email reply service
        const { EmailReplyService } = await import(
          "../services/email-reply.service"
        );
        const replyService = new EmailReplyService();

        if (!replyService.isConfigured()) {
          console.log("ℹ️ IMAP not configured. Skipping email reply check.");
          return {
            success: true,
            checked: submissions.length,
            found: 0,
            updated: 0,
            message: "IMAP not configured",
          };
        }

        // Check all pending replies
        const result = await replyService.checkAllPendingReplies();

        return {
          success: true,
          ...result,
        };
      } catch (error: any) {
        console.error("❌ Error checking email replies:", error);
        throw error;
      }
    });
  }
);

/**
 * Check published posts task (runs daily)
 * Monitors publisher websites for published guest posts
 */
export const checkPublishedPostsTask = inngest.createFunction(
  { id: "check-published-posts" },
  { cron: "0 0 * * *" }, // Daily at midnight
  async ({ step }) => {
    return await step.run("check-published-posts", async () => {
      try {
        console.log("🔍 Checking for published guest posts...");

        // Get all accepted submissions that haven't been published yet
        const submissions = await prisma.guestPostSubmission.findMany({
          where: {
            status: "ACCEPTED",
            publishedAt: null,
            // Check submissions from last 90 days
            acceptedAt: {
              gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
            },
          },
          include: {
            publisher: true,
            blog: true,
            campaign: {
              include: {
                business: true,
              },
            },
          },
          take: 20, // Process 20 at a time to avoid rate limits
        });

        console.log(
          `Found ${submissions.length} accepted submissions to check`
        );

        // Import published post detector
        const { detectPublishedPost } = await import(
          "../utils/published-post-detector"
        );

        let publishedCount = 0;

        for (const submission of submissions) {
          try {
            const result = await detectPublishedPost(
              submission.publisher,
              submission
            );

            if (result.found && result.publishedUrl) {
              // Extract backlinks if we have the business website
              let backlinks: string[] = [];
              let businessWebsiteUrl: string | null = null;

              // Try to get business website from campaign first
              if (submission.campaign?.business?.businessWebsiteUrl) {
                businessWebsiteUrl =
                  submission.campaign.business.businessWebsiteUrl;
              } else {
                // If no campaign, fetch business directly from user
                const business = await prisma.business.findUnique({
                  where: { userId: submission.userId },
                  select: { businessWebsiteUrl: true },
                });
                businessWebsiteUrl = business?.businessWebsiteUrl || null;
              }

              if (businessWebsiteUrl) {
                const { extractBacklinks: extractBacklinksUtil } = await import(
                  "../utils/backlink-extractor"
                );
                const backlinkResult = await extractBacklinksUtil(
                  result.publishedUrl,
                  businessWebsiteUrl
                );
                backlinks = backlinkResult.backlinks || [];
              }

              // Update submission status
              await prisma.guestPostSubmission.update({
                where: { id: submission.id },
                data: {
                  status: "PUBLISHED",
                  publishedAt: new Date(),
                  publishedUrl: result.publishedUrl,
                  publishedTitle: result.publishedTitle || submission.title,
                  backlinksReceived: backlinks,
                },
              });

              publishedCount++;
              console.log(
                `✅ Found published post for submission ${submission.id}`
              );
            }

            // Update last checked timestamp
            await prisma.guestPostSubmission.update({
              where: { id: submission.id },
              data: {
                lastCheckedAt: new Date(),
              },
            });

            // Small delay to avoid rate limiting
            await new Promise((resolve) => setTimeout(resolve, 2000));
          } catch (error: any) {
            console.error(`Error checking submission ${submission.id}:`, error);
            // Continue with next submission
          }
        }

        console.log(
          `✅ Published post check completed. Found ${publishedCount} published posts`
        );

        return {
          success: true,
          checked: submissions.length,
          published: publishedCount,
        };
      } catch (error: any) {
        console.error("❌ Error checking published posts:", error);
        throw error;
      }
    });
  }
);

/**
 * Automatic publisher discovery task (runs weekly)
 * Discovers new guest posting opportunities for all active users
 */
export const autoDiscoverPublishersTask = inngest.createFunction(
  { id: "auto-discover-publishers" },
  { cron: "0 2 * * 1" }, // Every Monday at 2 AM
  async ({ step }) => {
    return await step.run("auto-discover-publishers", async () => {
      try {
        console.log(
          "🔍 Starting automatic publisher discovery for all users..."
        );

        // Get all users with businesses and keywords
        const users = await prisma.user.findMany({
          where: {
            onboarding: true, // Only users who completed onboarding
          },
          include: {
            business: {
              include: {
                keywords: {
                  where: {
                    keywordType: "MUST_HAVE", // Use MUST_HAVE keywords for discovery
                  },
                  take: 10, // Top 10 keywords
                },
                competitiors: {
                  take: 5, // Get competitors for discovery
                },
              },
            },
            GuestPostCampaigns: {
              where: {
                status: "ACTIVE", // Only active campaigns
              },
              take: 1, // Check if user has active campaigns
            },
          },
        });

        console.log(`Found ${users.length} users to discover publishers for`);

        const { PublisherDiscoveryService } = await import(
          "../services/publisher-discovery.service"
        );
        const discoveryService = new PublisherDiscoveryService();

        const results = [];

        for (const user of users) {
          try {
            if (!user.business) {
              console.log(`⏭️ Skipping user ${user.id} - no business data`);
              continue;
            }

            // Extract keywords from business
            const keywords = user.business.keywords.map((k) => k.keyword);
            if (keywords.length === 0) {
              console.log(`⏭️ Skipping user ${user.id} - no keywords`);
              continue;
            }

            // Determine niche from business type or use keywords
            const niche =
              user.business.businessType?.split(",")[0]?.trim() || keywords[0];

            console.log(
              `🔍 Discovering publishers for user ${
                user.id
              } with keywords: ${keywords.slice(0, 3).join(", ")}...`
            );

            // Discover from multiple sources
            const sources = ["reddit", "medium"];
            let discoveredPublishers: any[] = [];

            // If user has competitors, also discover from competitors
            if (
              user.business.competitiors &&
              user.business.competitiors.length > 0
            ) {
              // Get competitor domains for competitor discovery
              const competitorDomains = user.business.competitiors
                .map((c) => c.url)
                .filter((url) => url && url.trim().length > 0)
                .slice(0, 3); // Limit to 3 competitors

              // Discover from competitors separately (it needs competitor domains)
              if (competitorDomains.length > 0) {
                try {
                  const competitorPublishers =
                    await discoveryService.discoverFromCompetitors(
                      competitorDomains,
                      user.id,
                      10 // 10 publishers from competitors
                    );

                  if (competitorPublishers.length > 0) {
                    // Add to discovered publishers
                    discoveredPublishers.push(...competitorPublishers);
                  }
                } catch (error: any) {
                  console.error(
                    `Error discovering from competitors for user ${user.id}:`,
                    error.message
                  );
                  // Continue with other sources even if competitor discovery fails
                }
              }
            }

            // Discover from Reddit and Medium (competitor discovery handled separately above)
            const nonCompetitorSources = sources.filter(
              (s) => s !== "competitors"
            );
            if (nonCompetitorSources.length > 0) {
              const redditMediumPublishers =
                await discoveryService.discoverPublishers(
                  nonCompetitorSources,
                  keywords,
                  niche,
                  {
                    minDomainAuthority: 20, // Minimum DA 20
                    minAIConfidence: 0.5, // Minimum AI confidence 50%
                  },
                  15 // Discover 15 publishers per user
                );

              discoveredPublishers.push(...redditMediumPublishers);
            }

            if (discoveredPublishers.length === 0) {
              console.log(`ℹ️ No publishers found for user ${user.id}`);
              results.push({
                userId: user.id,
                discovered: 0,
                created: 0,
                skipped: 0,
              });
              continue;
            }

            // Bulk create publishers and mark as suggested (auto-discovery)
            const bulkResult = await discoveryService.bulkCreatePublishers(
              user.id,
              discoveredPublishers,
              true // Mark as suggested for auto-discovery
            );

            results.push({
              userId: user.id,
              discovered: discoveredPublishers.length,
              created: bulkResult.created,
              skipped: bulkResult.skipped,
              errors: bulkResult.errors,
            });

            // Add delay between users to respect rate limits
            await new Promise((resolve) => setTimeout(resolve, 2000)); // 2 seconds
          } catch (error: any) {
            console.error(
              `❌ Error discovering publishers for user ${user.id}:`,
              error
            );
            results.push({
              userId: user.id,
              error: error.message,
            });
          }
        }

        const totalDiscovered = results.reduce(
          (sum, r) => sum + (r.discovered || 0),
          0
        );
        const totalCreated = results.reduce(
          (sum, r) => sum + (r.created || 0),
          0
        );

        console.log(
          `✅ Automatic publisher discovery completed: ${totalCreated} new publishers suggested across ${results.length} users`
        );

        return {
          success: true,
          message: `Discovered ${totalDiscovered} publishers, created ${totalCreated} new suggestions`,
          totalUsers: users.length,
          results,
        };
      } catch (error: any) {
        console.error("❌ Error in automatic publisher discovery:", error);
        throw error;
      }
    });
  }
);

/**
 * Auto-discover publishers for active campaigns
 * Runs daily to find new opportunities for active campaigns
 */
export const autoDiscoverForCampaignsTask = inngest.createFunction(
  { id: "auto-discover-for-campaigns" },
  { cron: "0 3 * * *" }, // Daily at 3 AM
  async ({ step }) => {
    return await step.run("auto-discover-for-campaigns", async () => {
      try {
        console.log("🎯 Starting publisher discovery for active campaigns...");

        // Get all active campaigns
        const campaigns = await prisma.guestPostCampaign.findMany({
          where: {
            status: "ACTIVE",
            endDate: {
              gte: new Date(), // Not expired
            },
          },
          include: {
            business: {
              include: {
                keywords: {
                  where: {
                    keywordType: "MUST_HAVE",
                  },
                  take: 10,
                },
              },
            },
            submissions: {
              select: {
                publisherId: true,
              },
            },
          },
        });

        console.log(`Found ${campaigns.length} active campaigns`);

        const { PublisherDiscoveryService } = await import(
          "../services/publisher-discovery.service"
        );
        const discoveryService = new PublisherDiscoveryService();

        const results = [];

        for (const campaign of campaigns) {
          try {
            if (!campaign.business) {
              continue;
            }

            // Get keywords from campaign or business
            const keywords = campaign.targetKeywords?.length
              ? campaign.targetKeywords
              : campaign.business.keywords.map((k) => k.keyword);

            if (keywords.length === 0) {
              continue;
            }

            // Get already used publisher IDs to avoid duplicates
            const usedPublisherIds = new Set(
              campaign.submissions.map((s) => s.publisherId)
            );

            // Discover publishers
            const discoveredPublishers =
              await discoveryService.discoverPublishers(
                ["reddit", "medium"],
                keywords,
                campaign.targetNiche || undefined,
                {
                  minDomainAuthority: campaign.minDomainAuthority || 20,
                  minAIConfidence: 0.5,
                },
                10 // 10 per campaign
              );

            if (discoveredPublishers.length === 0) {
              continue;
            }

            // Create publishers and mark as suggested (auto-discovery for campaign)
            const bulkResult = await discoveryService.bulkCreatePublishers(
              campaign.userId,
              discoveredPublishers,
              true // Mark as suggested for auto-discovery
            );

            results.push({
              campaignId: campaign.id,
              campaignName: campaign.name,
              discovered: discoveredPublishers.length,
              created: bulkResult.created,
            });

            await new Promise((resolve) => setTimeout(resolve, 2000));
          } catch (error: any) {
            console.error(
              `❌ Error discovering for campaign ${campaign.id}:`,
              error
            );
          }
        }

        console.log(
          `✅ Campaign discovery completed: ${results.length} campaigns processed`
        );

        return {
          success: true,
          campaignsProcessed: results.length,
          results,
        };
      } catch (error: any) {
        console.error("❌ Error in campaign publisher discovery:", error);
        throw error;
      }
    });
  }
);

/**
 * Auto-create submissions for campaigns with automation enabled
 * Runs daily to create submissions for matched publishers
 */
export const autoCreateSubmissionsTask = inngest.createFunction(
  { id: "auto-create-submissions" },
  { cron: "0 4 * * *" }, // Daily at 4 AM
  async ({ step }) => {
    return await step.run("auto-create-submissions", async () => {
      try {
        console.log("📝 Starting auto-submission creation for campaigns...");

        const campaigns = await prisma.guestPostCampaign.findMany({
          where: {
            status: "ACTIVE",
            autoCreateSubmissions: true,
            endDate: {
              gte: new Date(),
            },
          },
          include: {
            business: {
              include: {
                keywords: true,
              },
            },
            submissions: {
              select: {
                id: true,
                publisherId: true,
                createdAt: true,
              },
            },
          },
        });

        console.log(
          `Found ${campaigns.length} campaigns with auto-create enabled`
        );

        const results = [];

        for (const campaign of campaigns) {
          try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const submissionsToday = campaign.submissions.filter(
              (s) => new Date(s.createdAt) >= today
            ).length;

            const maxPerDay = campaign.maxSubmissionsPerDay || 5;
            if (submissionsToday >= maxPerDay) {
              console.log(
                `⏭️ Campaign ${campaign.id} reached daily limit (${submissionsToday}/${maxPerDay})`
              );
              continue;
            }

            const publishers = await prisma.guestPostPublisher.findMany({
              where: {
                userId: campaign.userId,
                isActive: true,
                OR: [{ isSuggested: true }, { isVerified: true }],
                domainAuthority: campaign.minDomainAuthority
                  ? { gte: campaign.minDomainAuthority }
                  : undefined,
                niche: campaign.targetNiche
                  ? { contains: campaign.targetNiche, mode: "insensitive" }
                  : undefined,
                id: {
                  notIn: campaign.submissions.map((s) => s.publisherId),
                },
              },
              take: maxPerDay - submissionsToday,
            });

            if (publishers.length === 0) {
              console.log(
                `ℹ️ No matching publishers for campaign ${campaign.id}`
              );
              continue;
            }

            const blogs = await prisma.blog.findMany({
              where: {
                userId: campaign.userId,
              },
              orderBy: {
                createdAt: "desc",
              },
              take: 10,
            });

            let created = 0;

            for (const publisher of publishers) {
              try {
                if (campaign.autoApprovePublishers && publisher.isSuggested) {
                  await prisma.guestPostPublisher.update({
                    where: { id: publisher.id },
                    data: {
                      isSuggested: false,
                      isVerified: true,
                    },
                  });
                }

                const selectedBlog =
                  blogs.length > 0
                    ? blogs[Math.floor(Math.random() * blogs.length)]
                    : null;

                const keywords =
                  campaign.targetKeywords ||
                  campaign.business.keywords.map((k) => k.keyword);
                const titleKeyword =
                  keywords.length > 0
                    ? keywords[Math.floor(Math.random() * keywords.length)]
                    : "Guest Post";
                const title = `Guest Post: ${titleKeyword} - ${campaign.name}`;

                const submission = await prisma.guestPostSubmission.create({
                  data: {
                    userId: campaign.userId,
                    campaignId: campaign.id,
                    publisherId: publisher.id,
                    blogId: selectedBlog?.id,
                    title: title,
                    status: "DRAFT",
                    proposedTopic: `Guest post about ${titleKeyword} for ${publisher.name}`,
                  },
                });

                created++;

                if (campaign.autoGeneratePitch) {
                  await inngest.send({
                    name: "guest-posting/auto-pitch",
                    data: {
                      submissionId: submission.id,
                      campaignId: campaign.id,
                      autoSend: campaign.autoSendPitch,
                      delayHours: campaign.autoPitchDelayHours || 0,
                    },
                  });
                }

                console.log(
                  `✅ Created submission ${submission.id} for campaign ${campaign.id}`
                );
              } catch (error: any) {
                console.error(
                  `❌ Error creating submission for publisher ${publisher.id}:`,
                  error
                );
              }
            }

            results.push({
              campaignId: campaign.id,
              campaignName: campaign.name,
              created,
            });
          } catch (error: any) {
            console.error(
              `❌ Error processing campaign ${campaign.id}:`,
              error
            );
          }
        }

        return {
          success: true,
          campaignsProcessed: results.length,
          results,
        };
      } catch (error: any) {
        console.error("❌ Error in auto-submission creation:", error);
        throw error;
      }
    });
  }
);

/**
 * Auto-generate and send pitch emails for submissions
 * Triggered when auto-generate-pitch is enabled
 */
export const autoGenerateAndSendPitchTask = inngest.createFunction(
  { id: "auto-generate-and-send-pitch" },
  { event: "guest-posting/auto-pitch" },
  async ({ event, step }) => {
    const { submissionId, campaignId, autoSend, delayHours } = event.data;

    return await step.run("auto-generate-pitch", async () => {
      try {
        console.log(`🤖 Auto-generating pitch for submission ${submissionId}`);

        const submission = await prisma.guestPostSubmission.findUnique({
          where: { id: submissionId },
          include: {
            publisher: true,
            blog: true,
            campaign: {
              include: {
                business: {
                  include: {
                    User: true,
                  },
                },
              },
            },
          },
        });

        if (!submission || submission.status !== "DRAFT") {
          throw new Error("Submission not found or not in DRAFT status");
        }

        if (!submission.publisher.contactEmail) {
          throw new Error("Publisher contact email is required");
        }

        const { generatePitchEmailLLM } = await import(
          "../llm/guest-posting/generate-pitch-email.llm"
        );

        // Get business if not in campaign
        let business = submission.campaign?.business;
        let userData:
          | { firstName?: string; lastName?: string; email?: string }
          | undefined;

        if (business && "User" in business && business.User) {
          const user = business.User as {
            firstName?: string | null;
            lastName?: string | null;
            email?: string | null;
          };
          userData = {
            firstName: user.firstName || undefined,
            lastName: user.lastName || undefined,
            email: user.email || undefined,
          };
        } else if (!business) {
          // Fetch business with user data
          const fetchedBusiness = await prisma.business.findUnique({
            where: { userId: submission.userId },
            include: {
              User: true,
            },
          });

          if (fetchedBusiness) {
            business = fetchedBusiness;
            if (fetchedBusiness.User) {
              const user = fetchedBusiness.User as {
                firstName?: string | null;
                lastName?: string | null;
                email?: string | null;
              };
              userData = {
                firstName: user.firstName || undefined,
                lastName: user.lastName || undefined,
                email: user.email || undefined,
              };
            }
          }
        }

        if (!business) {
          throw new Error("Business not found for pitch generation");
        }

        // Prepare data for pitch generation
        const pitchData = {
          publisher: submission.publisher,
          business: business,
          submission: {
            title: submission.title,
            proposedTopic: submission.proposedTopic || undefined,
            blogId: submission.blogId || undefined,
          },
          blog: submission.blog || null,
          user: userData || {
            firstName: undefined,
            lastName: undefined,
            email: undefined,
          },
        };

        const pitchResult = await generatePitchEmailLLM(pitchData as any);

        await prisma.guestPostSubmission.update({
          where: { id: submissionId },
          data: {
            pitchEmail: pitchResult.textContent,
            autoGeneratedPitch: true,
          },
        });

        console.log(`✅ Pitch generated for submission ${submissionId}`);

        if (autoSend) {
          const delayMs = (delayHours || 0) * 60 * 60 * 1000;

          if (delayMs > 0) {
            await inngest.send({
              name: "guest-posting/send-pitch",
              data: {
                submissionId: submissionId,
                userId: submission.userId,
              },
              ts: Date.now() + delayMs,
            });
          } else {
            await inngest.send({
              name: "guest-posting/send-pitch",
              data: {
                submissionId: submissionId,
                userId: submission.userId,
              },
            });
          }
        }

        return {
          success: true,
          submissionId,
          autoSend,
        };
      } catch (error: any) {
        console.error(`❌ Error auto-generating pitch:`, error);
        throw error;
      }
    });
  }
);

/**
 * Discover and process sitemap in the background
 * Runs after onboarding to avoid blocking the response
 */
export const discoverSitemapTask = inngest.createFunction(
  { id: "discover-sitemap" },
  { event: "sitemap/discover" },
  async ({ event, step }) => {
    const { userId, websiteUrl } = event.data;

    return await step.run("discover-sitemap", async () => {
      try {
        console.log(`🔍 Starting sitemap discovery for user ${userId}`);

        const { discoverSitemapUrl, fetchSitemapUrls } = await import(
          "../utils/tools.utils"
        );
        const { upsertSitemapUrls } = await import("../config/pinecone.config");

        // Discover sitemap URL
        const discoveredSitemapUrl = await discoverSitemapUrl(websiteUrl);

        if (!discoveredSitemapUrl) {
          console.log(`ℹ️ No sitemap found for: ${websiteUrl}`);
          return {
            success: true,
            message: "No sitemap found",
            discovered: false,
            userId,
          };
        }

        console.log(`✅ Sitemap discovered: ${discoveredSitemapUrl}`);

        // Fetch all URLs from sitemap
        const sitemapUrls = await fetchSitemapUrls(discoveredSitemapUrl);
        console.log(`📋 Found ${sitemapUrls.length} URLs in sitemap`);

        // Get business ID
        const business = await prisma.business.findUnique({
          where: { userId },
        });

        if (!business) {
          console.warn(`⚠️ Business not found for user ${userId}`);
          return {
            success: false,
            message: "Business not found",
            userId,
          };
        }

        if (sitemapUrls.length > 0) {
          // Update or create SitemapUrls record
          await prisma.sitemapUrls.upsert({
            where: { userId },
            update: {
              urls: sitemapUrls,
              businessId: business.id,
            },
            create: {
              urls: sitemapUrls,
              businessId: business.id,
              userId,
            },
          });

          // Upsert to Pinecone for vector search
          await upsertSitemapUrls(business.id, userId, sitemapUrls);
          console.log(`✅ Sitemap URLs saved to database and Pinecone`);
        }

        const result = {
          success: true,
          message: "Sitemap discovered and processed successfully",
          discovered: true,
          totalUrls: sitemapUrls.length,
          userId,
          businessId: business.id,
        };

        // 🆕 NEW: After sitemap completes, trigger blog image extraction
        // Note: Using inngest.send() directly (not in a step) to avoid nested steps
        if (result.success && result.discovered && sitemapUrls.length > 0) {
          try {
            await inngest.send({
              name: "blog-images/extract",
              data: {
                businessId: result.businessId,
                userId: result.userId,
                websiteUrl,
                useSitemap: true,
              },
            });
            console.log(
              `✅ Triggered blog image extraction after sitemap discovery`
            );
          } catch (extractError) {
            console.error(
              "⚠️ Failed to trigger blog image extraction:",
              extractError
            );
            // Don't fail sitemap task if image extraction trigger fails
          }
        }

        return result;
      } catch (error: any) {
        // Don't fail - sitemap discovery is non-critical
        console.error(`⚠️ Sitemap discovery failed for user ${userId}:`, error);
        return {
          success: false,
          message: error.message || "Sitemap discovery failed",
          userId,
        };
      }
    });
  }
);

export const extractBlogImagesTask = inngest.createFunction(
  { id: "extract-blog-images" },
  { event: "blog-images/extract" },
  async ({ event, step }) => {
    const { businessId, userId, websiteUrl, useSitemap = true } = event.data;

    return await step.run("extract-blog-images", async () => {
      try {
        console.log(
          `📸 Starting blog image extraction for business ${businessId}`
        );
        console.log(`   Using ${useSitemap ? "sitemap" : "homepage"} approach`);

        const { BlogImageExtractionService } = await import(
          "../services/blog-image-extraction.service"
        );
        const service = new BlogImageExtractionService();

        // Get website URL if not provided
        let siteUrl = websiteUrl;
        if (!siteUrl) {
          const business = await prisma.business.findUnique({
            where: { id: businessId },
            select: { businessWebsiteUrl: true },
          });
          siteUrl = business?.businessWebsiteUrl;
        }

        if (!siteUrl) {
          throw new Error("Website URL not found");
        }

        const result = await service.extractBlogImages(
          businessId,
          siteUrl,
          useSitemap
        );

        console.log(
          `✅ Extracted ${result.imageCount} blog images from ${result.source}`
        );

        return {
          success: true,
          imageCount: result.imageCount,
          source: result.source,
          businessId,
        };
      } catch (error: any) {
        console.error("❌ Blog image extraction failed:", error);
        throw error;
      }
    });
  }
);

export const functions = [
  generateKeywordsTask,
  generateBlogTask,
  dailyBlogScheduler,
  brandAnalysisTask,
  autoPublishBlogTask,
  syncExternalBacklinksTask,
  manualSyncBacklinksTask,
  discoverSitemapTask,
  extractBlogImagesTask,
  sendPitchEmailTask,
  checkEmailRepliesTask,
  checkPublishedPostsTask,
  autoDiscoverPublishersTask,
  autoDiscoverForCampaignsTask,
  autoCreateSubmissionsTask,
  autoGenerateAndSendPitchTask,
];
