-- AlterTable
ALTER TABLE "PublishingIntegration" ADD COLUMN     "webflowConnectionMethod" TEXT DEFAULT 'API_KEY',
ADD COLUMN     "webflowOAuthTokenId" TEXT;

-- CreateTable
CREATE TABLE "WebflowOAuthToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "siteName" TEXT,
    "siteUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebflowOAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WebflowOAuthToken_userId_idx" ON "WebflowOAuthToken"("userId");

-- CreateIndex
CREATE INDEX "WebflowOAuthToken_siteId_idx" ON "WebflowOAuthToken"("siteId");

-- CreateIndex
CREATE INDEX "WebflowOAuthToken_isActive_idx" ON "WebflowOAuthToken"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "WebflowOAuthToken_userId_siteId_key" ON "WebflowOAuthToken"("userId", "siteId");

-- AddForeignKey
ALTER TABLE "PublishingIntegration" ADD CONSTRAINT "PublishingIntegration_webflowOAuthTokenId_fkey" FOREIGN KEY ("webflowOAuthTokenId") REFERENCES "WebflowOAuthToken"("id") ON DELETE SET NULL ON UPDATE CASCADE;
