-- CreateTable
CREATE TABLE "GoogleMyBusiness" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "tokenExpiry" TIMESTAMP(3) NOT NULL,
    "accountId" TEXT,
    "locationId" TEXT,
    "businessName" TEXT,
    "businessAddress" TEXT,
    "businessPhone" TEXT,
    "businessWebsite" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GoogleMyBusiness_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GMBPost" (
    "id" TEXT NOT NULL,
    "gmbId" TEXT NOT NULL,
    "postId" TEXT,
    "postType" TEXT NOT NULL,
    "title" TEXT,
    "summary" TEXT,
    "callToAction" TEXT,
    "mediaUrls" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GMBPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GMBReview" (
    "id" TEXT NOT NULL,
    "gmbId" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "reviewerName" TEXT NOT NULL,
    "reviewerPhoto" TEXT,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "reviewDate" TIMESTAMP(3) NOT NULL,
    "response" TEXT,
    "responseDate" TIMESTAMP(3),
    "isResponded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GMBReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GoogleMyBusiness_userId_key" ON "GoogleMyBusiness"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "GMBReview_reviewId_key" ON "GMBReview"("reviewId");

-- AddForeignKey
ALTER TABLE "GoogleMyBusiness" ADD CONSTRAINT "GoogleMyBusiness_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GMBPost" ADD CONSTRAINT "GMBPost_gmbId_fkey" FOREIGN KEY ("gmbId") REFERENCES "GoogleMyBusiness"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GMBReview" ADD CONSTRAINT "GMBReview_gmbId_fkey" FOREIGN KEY ("gmbId") REFERENCES "GoogleMyBusiness"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
