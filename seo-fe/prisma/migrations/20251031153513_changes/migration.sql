-- DropForeignKey
ALTER TABLE "public"."Backlinks" DROP CONSTRAINT "Backlinks_referredBusinessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Blog" DROP CONSTRAINT "Blog_businessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Blog" DROP CONSTRAINT "Blog_customFieldId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Blog" DROP CONSTRAINT "Blog_metaId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Blog" DROP CONSTRAINT "Blog_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."BrandAnalysis" DROP CONSTRAINT "BrandAnalysis_businessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Business" DROP CONSTRAINT "Business_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."CompetitiveAdvantage" DROP CONSTRAINT "CompetitiveAdvantage_businessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Competitors" DROP CONSTRAINT "Competitors_businessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GMBPost" DROP CONSTRAINT "GMBPost_gmbId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GMBReview" DROP CONSTRAINT "GMBReview_gmbId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GeneratedImage" DROP CONSTRAINT "GeneratedImage_blogId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GoogleMyBusiness" DROP CONSTRAINT "GoogleMyBusiness_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Keywords" DROP CONSTRAINT "Keywords_businessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Plan" DROP CONSTRAINT "Plan_blogId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Plan" DROP CONSTRAINT "Plan_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."SitemapUrls" DROP CONSTRAINT "SitemapUrls_businessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."SitemapUrls" DROP CONSTRAINT "SitemapUrls_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Subscription" DROP CONSTRAINT "Subscription_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."WordPressintegration" DROP CONSTRAINT "WordPressintegration_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."currentRanking" DROP CONSTRAINT "currentRanking_businessId_fkey";

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Keywords" ADD CONSTRAINT "Keywords_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitiveAdvantage" ADD CONSTRAINT "CompetitiveAdvantage_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Competitors" ADD CONSTRAINT "Competitors_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "currentRanking" ADD CONSTRAINT "currentRanking_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Blog" ADD CONSTRAINT "Blog_metaId_fkey" FOREIGN KEY ("metaId") REFERENCES "Meta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Blog" ADD CONSTRAINT "Blog_customFieldId_fkey" FOREIGN KEY ("customFieldId") REFERENCES "CustomField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Blog" ADD CONSTRAINT "Blog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Blog" ADD CONSTRAINT "Blog_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SitemapUrls" ADD CONSTRAINT "SitemapUrls_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SitemapUrls" ADD CONSTRAINT "SitemapUrls_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Plan" ADD CONSTRAINT "Plan_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "Blog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Plan" ADD CONSTRAINT "Plan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WordPressintegration" ADD CONSTRAINT "WordPressintegration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoogleMyBusiness" ADD CONSTRAINT "GoogleMyBusiness_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GMBPost" ADD CONSTRAINT "GMBPost_gmbId_fkey" FOREIGN KEY ("gmbId") REFERENCES "GoogleMyBusiness"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GMBReview" ADD CONSTRAINT "GMBReview_gmbId_fkey" FOREIGN KEY ("gmbId") REFERENCES "GoogleMyBusiness"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Backlinks" ADD CONSTRAINT "Backlinks_referredBusinessId_fkey" FOREIGN KEY ("referredBusinessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandAnalysis" ADD CONSTRAINT "BrandAnalysis_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedImage" ADD CONSTRAINT "GeneratedImage_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "Blog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
