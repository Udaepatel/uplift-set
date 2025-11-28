-- CreateTable
CREATE TABLE "WebsiteAnalysis" (
    "id" TEXT NOT NULL,
    "scrapedUrl" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsiteAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandIdentity" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT,
    "platform" TEXT,
    "favicon" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandIdentity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandLogo" (
    "id" TEXT NOT NULL,
    "brandIdentityId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandLogo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Design" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Design_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DesignColor" (
    "id" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "hex" TEXT NOT NULL,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DesignColor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DesignFont" (
    "id" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "family" TEXT,
    "weight" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DesignFont_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TechStack" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "frontend" TEXT[],
    "backend" TEXT[],
    "database" TEXT[],
    "automation" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TechStack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoreServices" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "topLevel" TEXT[],
    "subOfferings" TEXT[],
    "industryFocus" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoreServices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recognition" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "awards" TEXT[],
    "partnerships" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recognition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SEO" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "title" TEXT,
    "metaDescription" TEXT,
    "canonicalUrl" TEXT,
    "targetKeywords" TEXT[],
    "openGraph" JSONB,
    "twitterCard" JSONB,
    "schema" JSONB,
    "analytics_tracking" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SEO_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sitemap" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "url" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sitemap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactInfo" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "contactUrl" TEXT,
    "bookingUrl" TEXT,
    "hours" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactInfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactLocation" (
    "id" TEXT NOT NULL,
    "contactInfoId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialMedia" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Navigation" (
    "id" TEXT NOT NULL,
    "websiteAnalysisId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Navigation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WebsiteAnalysis_businessId_key" ON "WebsiteAnalysis"("businessId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandIdentity_websiteAnalysisId_key" ON "BrandIdentity"("websiteAnalysisId");

-- CreateIndex
CREATE UNIQUE INDEX "Design_websiteAnalysisId_key" ON "Design"("websiteAnalysisId");

-- CreateIndex
CREATE UNIQUE INDEX "TechStack_websiteAnalysisId_key" ON "TechStack"("websiteAnalysisId");

-- CreateIndex
CREATE UNIQUE INDEX "CoreServices_websiteAnalysisId_key" ON "CoreServices"("websiteAnalysisId");

-- CreateIndex
CREATE UNIQUE INDEX "Recognition_websiteAnalysisId_key" ON "Recognition"("websiteAnalysisId");

-- CreateIndex
CREATE UNIQUE INDEX "SEO_websiteAnalysisId_key" ON "SEO"("websiteAnalysisId");

-- CreateIndex
CREATE UNIQUE INDEX "Sitemap_websiteAnalysisId_key" ON "Sitemap"("websiteAnalysisId");

-- CreateIndex
CREATE UNIQUE INDEX "ContactInfo_websiteAnalysisId_key" ON "ContactInfo"("websiteAnalysisId");

-- AddForeignKey
ALTER TABLE "WebsiteAnalysis" ADD CONSTRAINT "WebsiteAnalysis_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandIdentity" ADD CONSTRAINT "BrandIdentity_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandLogo" ADD CONSTRAINT "BrandLogo_brandIdentityId_fkey" FOREIGN KEY ("brandIdentityId") REFERENCES "BrandIdentity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Design" ADD CONSTRAINT "Design_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DesignColor" ADD CONSTRAINT "DesignColor_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DesignFont" ADD CONSTRAINT "DesignFont_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TechStack" ADD CONSTRAINT "TechStack_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoreServices" ADD CONSTRAINT "CoreServices_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recognition" ADD CONSTRAINT "Recognition_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SEO" ADD CONSTRAINT "SEO_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sitemap" ADD CONSTRAINT "Sitemap_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactInfo" ADD CONSTRAINT "ContactInfo_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactLocation" ADD CONSTRAINT "ContactLocation_contactInfoId_fkey" FOREIGN KEY ("contactInfoId") REFERENCES "ContactInfo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialMedia" ADD CONSTRAINT "SocialMedia_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Navigation" ADD CONSTRAINT "Navigation_websiteAnalysisId_fkey" FOREIGN KEY ("websiteAnalysisId") REFERENCES "WebsiteAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
