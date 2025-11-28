-- AlterTable
ALTER TABLE "PublishingIntegration" ADD COLUMN     "shopifyConnectionMethod" TEXT DEFAULT 'API_KEY',
ADD COLUMN     "shopifyOAuthTokenId" TEXT,
ADD COLUMN     "wordpressConnectionMethod" TEXT DEFAULT 'REST_API',
ADD COLUMN     "wordpressOAuthTokenId" TEXT;

-- CreateTable
CREATE TABLE "WordPressOAuthToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "wordpressSiteUrl" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "pluginVersion" TEXT,
    "wordpressVersion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WordPressOAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopifyOAuthToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "shopName" TEXT,
    "shopEmail" TEXT,
    "planName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopifyOAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WordPressOAuthToken_userId_idx" ON "WordPressOAuthToken"("userId");

-- CreateIndex
CREATE INDEX "WordPressOAuthToken_wordpressSiteUrl_idx" ON "WordPressOAuthToken"("wordpressSiteUrl");

-- CreateIndex
CREATE INDEX "WordPressOAuthToken_isActive_idx" ON "WordPressOAuthToken"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "WordPressOAuthToken_userId_wordpressSiteUrl_key" ON "WordPressOAuthToken"("userId", "wordpressSiteUrl");

-- CreateIndex
CREATE INDEX "ShopifyOAuthToken_userId_idx" ON "ShopifyOAuthToken"("userId");

-- CreateIndex
CREATE INDEX "ShopifyOAuthToken_shopDomain_idx" ON "ShopifyOAuthToken"("shopDomain");

-- CreateIndex
CREATE INDEX "ShopifyOAuthToken_isActive_idx" ON "ShopifyOAuthToken"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ShopifyOAuthToken_userId_shopDomain_key" ON "ShopifyOAuthToken"("userId", "shopDomain");

-- AddForeignKey
ALTER TABLE "PublishingIntegration" ADD CONSTRAINT "PublishingIntegration_wordpressOAuthTokenId_fkey" FOREIGN KEY ("wordpressOAuthTokenId") REFERENCES "WordPressOAuthToken"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingIntegration" ADD CONSTRAINT "PublishingIntegration_shopifyOAuthTokenId_fkey" FOREIGN KEY ("shopifyOAuthTokenId") REFERENCES "ShopifyOAuthToken"("id") ON DELETE SET NULL ON UPDATE CASCADE;
