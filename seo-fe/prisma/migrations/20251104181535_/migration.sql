-- CreateTable
CREATE TABLE "ExternalBacklink" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "targetUrl" TEXT NOT NULL,
    "targetDomain" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "sourceDomain" TEXT NOT NULL,
    "sourceDomainRank" INTEGER,
    "sourceDomainType" TEXT,
    "anchorText" TEXT,
    "anchorType" TEXT,
    "linkType" TEXT,
    "linkPosition" TEXT,
    "domainAuthority" DOUBLE PRECISION,
    "pageAuthority" DOUBLE PRECISION,
    "spamScore" DOUBLE PRECISION,
    "trustScore" DOUBLE PRECISION,
    "citationFlow" DOUBLE PRECISION,
    "trustFlow" DOUBLE PRECISION,
    "backlinkId" TEXT,
    "firstSeen" TIMESTAMP(3),
    "lastSeen" TIMESTAMP(3),
    "lostAt" TIMESTAMP(3),
    "isLost" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "isReviewed" BOOLEAN NOT NULL DEFAULT false,
    "reviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastSyncedAt" TIMESTAMP(3),

    CONSTRAINT "ExternalBacklink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalBacklinkSummary" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "totalBacklinks" INTEGER NOT NULL DEFAULT 0,
    "totalReferringDomains" INTEGER NOT NULL DEFAULT 0,
    "totalReferringIps" INTEGER NOT NULL DEFAULT 0,
    "dofollowBacklinks" INTEGER NOT NULL DEFAULT 0,
    "nofollowBacklinks" INTEGER NOT NULL DEFAULT 0,
    "sponsoredBacklinks" INTEGER NOT NULL DEFAULT 0,
    "ugcBacklinks" INTEGER NOT NULL DEFAULT 0,
    "averageDomainAuthority" DOUBLE PRECISION,
    "averagePageAuthority" DOUBLE PRECISION,
    "averageSpamScore" DOUBLE PRECISION,
    "averageTrustScore" DOUBLE PRECISION,
    "newBacklinksThisMonth" INTEGER NOT NULL DEFAULT 0,
    "lostBacklinksThisMonth" INTEGER NOT NULL DEFAULT 0,
    "growthRate" DOUBLE PRECISION,
    "lastSyncedAt" TIMESTAMP(3),
    "syncStatus" TEXT NOT NULL DEFAULT 'pending',
    "syncError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalBacklinkSummary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalReferringDomain" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "domainAuthority" DOUBLE PRECISION,
    "domainRank" INTEGER,
    "domainType" TEXT,
    "totalBacklinks" INTEGER NOT NULL DEFAULT 0,
    "dofollowBacklinks" INTEGER NOT NULL DEFAULT 0,
    "nofollowBacklinks" INTEGER NOT NULL DEFAULT 0,
    "spamScore" DOUBLE PRECISION,
    "trustScore" DOUBLE PRECISION,
    "citationFlow" DOUBLE PRECISION,
    "trustFlow" DOUBLE PRECISION,
    "firstSeen" TIMESTAMP(3),
    "lastSeen" TIMESTAMP(3),
    "domainId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalReferringDomain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalBacklinkAnchor" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "anchorText" TEXT NOT NULL,
    "anchorType" TEXT,
    "occurrenceCount" INTEGER NOT NULL DEFAULT 0,
    "referringDomainsCount" INTEGER NOT NULL DEFAULT 0,
    "averageDomainAuthority" DOUBLE PRECISION,
    "averagePageAuthority" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalBacklinkAnchor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExternalBacklink_businessId_idx" ON "ExternalBacklink"("businessId");

-- CreateIndex
CREATE INDEX "ExternalBacklink_targetDomain_idx" ON "ExternalBacklink"("targetDomain");

-- CreateIndex
CREATE INDEX "ExternalBacklink_sourceDomain_idx" ON "ExternalBacklink"("sourceDomain");

-- CreateIndex
CREATE INDEX "ExternalBacklink_status_idx" ON "ExternalBacklink"("status");

-- CreateIndex
CREATE INDEX "ExternalBacklink_isLost_idx" ON "ExternalBacklink"("isLost");

-- CreateIndex
CREATE INDEX "ExternalBacklink_targetUrl_idx" ON "ExternalBacklink"("targetUrl");

-- CreateIndex
CREATE INDEX "ExternalBacklink_sourceUrl_idx" ON "ExternalBacklink"("sourceUrl");

-- CreateIndex
CREATE UNIQUE INDEX "ExternalBacklink_businessId_sourceUrl_targetUrl_key" ON "ExternalBacklink"("businessId", "sourceUrl", "targetUrl");

-- CreateIndex
CREATE UNIQUE INDEX "ExternalBacklinkSummary_businessId_key" ON "ExternalBacklinkSummary"("businessId");

-- CreateIndex
CREATE INDEX "ExternalReferringDomain_businessId_idx" ON "ExternalReferringDomain"("businessId");

-- CreateIndex
CREATE INDEX "ExternalReferringDomain_domain_idx" ON "ExternalReferringDomain"("domain");

-- CreateIndex
CREATE UNIQUE INDEX "ExternalReferringDomain_businessId_domain_key" ON "ExternalReferringDomain"("businessId", "domain");

-- CreateIndex
CREATE INDEX "ExternalBacklinkAnchor_businessId_idx" ON "ExternalBacklinkAnchor"("businessId");

-- CreateIndex
CREATE INDEX "ExternalBacklinkAnchor_anchorText_idx" ON "ExternalBacklinkAnchor"("anchorText");

-- CreateIndex
CREATE UNIQUE INDEX "ExternalBacklinkAnchor_businessId_anchorText_key" ON "ExternalBacklinkAnchor"("businessId", "anchorText");

-- AddForeignKey
ALTER TABLE "ExternalBacklink" ADD CONSTRAINT "ExternalBacklink_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalBacklinkSummary" ADD CONSTRAINT "ExternalBacklinkSummary_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalReferringDomain" ADD CONSTRAINT "ExternalReferringDomain_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalBacklinkAnchor" ADD CONSTRAINT "ExternalBacklinkAnchor_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
