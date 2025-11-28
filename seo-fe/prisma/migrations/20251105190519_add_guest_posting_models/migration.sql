-- CreateTable
CREATE TABLE "GuestPostPublisher" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "websiteUrl" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "niche" TEXT,
    "domainAuthority" INTEGER,
    "domainRank" INTEGER,
    "monthlyTraffic" INTEGER,
    "spamScore" INTEGER,
    "contactEmail" TEXT,
    "contactName" TEXT,
    "submissionGuidelines" TEXT,
    "acceptedFormats" TEXT[],
    "minWordCount" INTEGER,
    "maxWordCount" INTEGER,
    "requiresPayment" BOOLEAN NOT NULL DEFAULT false,
    "priceRange" TEXT,
    "acceptsLinks" BOOLEAN NOT NULL DEFAULT true,
    "maxLinksPerPost" INTEGER,
    "linkTypesAllowed" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "responseTime" TEXT,
    "acceptanceRate" DOUBLE PRECISION,
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "marketplaceId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuestPostPublisher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestPostCampaign" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "targetKeywords" TEXT[],
    "targetNiche" TEXT,
    "minDomainAuthority" INTEGER,
    "maxBudget" DOUBLE PRECISION,
    "targetLinks" INTEGER NOT NULL DEFAULT 10,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "totalPublishers" INTEGER NOT NULL DEFAULT 0,
    "submissionsSent" INTEGER NOT NULL DEFAULT 0,
    "accepted" INTEGER NOT NULL DEFAULT 0,
    "published" INTEGER NOT NULL DEFAULT 0,
    "rejected" INTEGER NOT NULL DEFAULT 0,
    "totalSpent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuestPostCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestPostSubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "campaignId" TEXT,
    "publisherId" TEXT NOT NULL,
    "blogId" TEXT,
    "title" TEXT NOT NULL,
    "proposedTopic" TEXT,
    "pitchEmail" TEXT,
    "customContent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "pitchSentAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "publishedUrl" TEXT,
    "publishedTitle" TEXT,
    "backlinksReceived" TEXT[],
    "cost" DOUBLE PRECISION,
    "currency" TEXT DEFAULT 'USD',
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuestPostSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_GuestPostCampaignToGuestPostPublisher" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_GuestPostCampaignToGuestPostPublisher_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "GuestPostPublisher_userId_idx" ON "GuestPostPublisher"("userId");

-- CreateIndex
CREATE INDEX "GuestPostPublisher_domain_idx" ON "GuestPostPublisher"("domain");

-- CreateIndex
CREATE INDEX "GuestPostPublisher_niche_idx" ON "GuestPostPublisher"("niche");

-- CreateIndex
CREATE INDEX "GuestPostPublisher_isActive_idx" ON "GuestPostPublisher"("isActive");

-- CreateIndex
CREATE INDEX "GuestPostPublisher_domainAuthority_idx" ON "GuestPostPublisher"("domainAuthority");

-- CreateIndex
CREATE UNIQUE INDEX "GuestPostPublisher_userId_websiteUrl_key" ON "GuestPostPublisher"("userId", "websiteUrl");

-- CreateIndex
CREATE INDEX "GuestPostCampaign_userId_idx" ON "GuestPostCampaign"("userId");

-- CreateIndex
CREATE INDEX "GuestPostCampaign_businessId_idx" ON "GuestPostCampaign"("businessId");

-- CreateIndex
CREATE INDEX "GuestPostCampaign_status_idx" ON "GuestPostCampaign"("status");

-- CreateIndex
CREATE INDEX "GuestPostCampaign_createdAt_idx" ON "GuestPostCampaign"("createdAt");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_userId_idx" ON "GuestPostSubmission"("userId");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_campaignId_idx" ON "GuestPostSubmission"("campaignId");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_publisherId_idx" ON "GuestPostSubmission"("publisherId");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_status_idx" ON "GuestPostSubmission"("status");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_blogId_idx" ON "GuestPostSubmission"("blogId");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_publishedAt_idx" ON "GuestPostSubmission"("publishedAt");

-- CreateIndex
CREATE INDEX "_GuestPostCampaignToGuestPostPublisher_B_index" ON "_GuestPostCampaignToGuestPostPublisher"("B");

-- AddForeignKey
ALTER TABLE "GuestPostPublisher" ADD CONSTRAINT "GuestPostPublisher_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestPostCampaign" ADD CONSTRAINT "GuestPostCampaign_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestPostCampaign" ADD CONSTRAINT "GuestPostCampaign_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestPostSubmission" ADD CONSTRAINT "GuestPostSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestPostSubmission" ADD CONSTRAINT "GuestPostSubmission_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "GuestPostCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestPostSubmission" ADD CONSTRAINT "GuestPostSubmission_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "GuestPostPublisher"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestPostSubmission" ADD CONSTRAINT "GuestPostSubmission_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "Blog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GuestPostCampaignToGuestPostPublisher" ADD CONSTRAINT "_GuestPostCampaignToGuestPostPublisher_A_fkey" FOREIGN KEY ("A") REFERENCES "GuestPostCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_GuestPostCampaignToGuestPostPublisher" ADD CONSTRAINT "_GuestPostCampaignToGuestPostPublisher_B_fkey" FOREIGN KEY ("B") REFERENCES "GuestPostPublisher"("id") ON DELETE CASCADE ON UPDATE CASCADE;
