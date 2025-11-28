-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ConnectionPlatform" ADD VALUE 'REDDIT';
ALTER TYPE "ConnectionPlatform" ADD VALUE 'MEDIUM';

-- AlterTable
ALTER TABLE "PublishingIntegration" ADD COLUMN     "mediumOAuthTokenId" TEXT,
ADD COLUMN     "mediumPublicationId" TEXT,
ADD COLUMN     "redditOAuthTokenId" TEXT,
ADD COLUMN     "redditSubreddit" TEXT;

-- CreateTable
CREATE TABLE "RedditOAuthToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenType" TEXT NOT NULL DEFAULT 'bearer',
    "tokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "redditUsername" TEXT,
    "redditUserId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RedditOAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediumOAuthToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenType" TEXT NOT NULL DEFAULT 'bearer',
    "tokenExpiresAt" TIMESTAMP(3),
    "mediumUserId" TEXT,
    "mediumUsername" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediumOAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RedditOAuthToken_userId_idx" ON "RedditOAuthToken"("userId");

-- CreateIndex
CREATE INDEX "RedditOAuthToken_isActive_idx" ON "RedditOAuthToken"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "RedditOAuthToken_userId_key" ON "RedditOAuthToken"("userId");

-- CreateIndex
CREATE INDEX "MediumOAuthToken_userId_idx" ON "MediumOAuthToken"("userId");

-- CreateIndex
CREATE INDEX "MediumOAuthToken_isActive_idx" ON "MediumOAuthToken"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "MediumOAuthToken_userId_key" ON "MediumOAuthToken"("userId");

-- AddForeignKey
ALTER TABLE "PublishingIntegration" ADD CONSTRAINT "PublishingIntegration_redditOAuthTokenId_fkey" FOREIGN KEY ("redditOAuthTokenId") REFERENCES "RedditOAuthToken"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingIntegration" ADD CONSTRAINT "PublishingIntegration_mediumOAuthTokenId_fkey" FOREIGN KEY ("mediumOAuthTokenId") REFERENCES "MediumOAuthToken"("id") ON DELETE SET NULL ON UPDATE CASCADE;
