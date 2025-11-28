-- CreateTable
CREATE TABLE "SitemapUrls" (
    "id" TEXT NOT NULL,
    "urls" TEXT[],
    "businessId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "udpatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SitemapUrls_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SitemapUrls_businessId_key" ON "SitemapUrls"("businessId");

-- AddForeignKey
ALTER TABLE "SitemapUrls" ADD CONSTRAINT "SitemapUrls_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
