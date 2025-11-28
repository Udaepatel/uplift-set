/*
  Warnings:

  - You are about to drop the column `language` on the `Blog` table. All the data in the column will be lost.
  - You are about to drop the column `languageName` on the `Blog` table. All the data in the column will be lost.
  - You are about to drop the column `locale` on the `Blog` table. All the data in the column will be lost.
  - You are about to drop the column `localeName` on the `Blog` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('PENDING', 'PUBLISHING', 'PUBLISHED', 'FAILED', 'UPDATED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ConnectionPlatform" ADD VALUE 'FRAMER';
ALTER TYPE "ConnectionPlatform" ADD VALUE 'CUSTOM_API';

-- AlterTable
ALTER TABLE "Blog" DROP COLUMN "language",
DROP COLUMN "languageName",
DROP COLUMN "locale",
DROP COLUMN "localeName";

-- CreateTable
CREATE TABLE "PublishingIntegration" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platform" "ConnectionPlatform" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "autoPublish" BOOLEAN NOT NULL DEFAULT false,
    "publishAs" "PublishAs" NOT NULL DEFAULT 'PUBLISH',
    "wordpressUrl" TEXT,
    "wordpressUsername" TEXT,
    "wordpressPassword" VARCHAR(500),
    "webflowSiteId" TEXT,
    "webflowApiKey" VARCHAR(500),
    "webflowCollectionId" TEXT,
    "shopifyShopDomain" TEXT,
    "shopifyAccessToken" VARCHAR(500),
    "shopifyApiVersion" TEXT DEFAULT '2024-01',
    "shopifyBlogId" TEXT,
    "framerProjectId" TEXT,
    "framerApiKey" VARCHAR(500),
    "framerCollectionName" TEXT,
    "customApiUrl" TEXT,
    "customApiKey" VARCHAR(500),
    "customApiSecret" VARCHAR(500),
    "customApiMethod" TEXT DEFAULT 'POST',
    "customApiAuthType" TEXT DEFAULT 'bearer',
    "customApiHeaders" JSONB,
    "customApiPayloadMapping" JSONB,
    "customApiResponseMapping" JSONB,
    "connectionName" TEXT,
    "lastSyncAt" TIMESTAMP(3),
    "lastError" TEXT,
    "lastErrorAt" TIMESTAMP(3),
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublishingIntegration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishedBlog" (
    "id" TEXT NOT NULL,
    "blogId" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "platform" "ConnectionPlatform" NOT NULL,
    "externalPostId" TEXT,
    "externalPostUrl" TEXT,
    "status" "PublishStatus" NOT NULL DEFAULT 'PENDING',
    "publishStatus" TEXT,
    "publishedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "platformResponse" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublishedBlog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PublishingIntegration_userId_idx" ON "PublishingIntegration"("userId");

-- CreateIndex
CREATE INDEX "PublishingIntegration_platform_idx" ON "PublishingIntegration"("platform");

-- CreateIndex
CREATE UNIQUE INDEX "PublishingIntegration_userId_platform_key" ON "PublishingIntegration"("userId", "platform");

-- CreateIndex
CREATE INDEX "PublishedBlog_blogId_idx" ON "PublishedBlog"("blogId");

-- CreateIndex
CREATE INDEX "PublishedBlog_platform_idx" ON "PublishedBlog"("platform");

-- CreateIndex
CREATE INDEX "PublishedBlog_status_idx" ON "PublishedBlog"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PublishedBlog_blogId_integrationId_key" ON "PublishedBlog"("blogId", "integrationId");

-- AddForeignKey
ALTER TABLE "PublishingIntegration" ADD CONSTRAINT "PublishingIntegration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishedBlog" ADD CONSTRAINT "PublishedBlog_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "Blog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishedBlog" ADD CONSTRAINT "PublishedBlog_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "PublishingIntegration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
