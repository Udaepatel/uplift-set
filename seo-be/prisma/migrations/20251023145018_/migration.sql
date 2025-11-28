-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "isUsed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "keywordCategory" TEXT,
ADD COLUMN     "keywordIntent" TEXT,
ADD COLUMN     "similarityScore" DOUBLE PRECISION,
ADD COLUMN     "usedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "keywordGenerationCompletedAt" TIMESTAMP(3),
ADD COLUMN     "keywordGenerationStartedAt" TIMESTAMP(3),
ADD COLUMN     "keywordGenerationStatus" TEXT NOT NULL DEFAULT 'idle';

-- CreateTable
CREATE TABLE "BrandAnalysis" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "primaryColors" TEXT[],
    "secondaryColors" TEXT[],
    "fontFamily" TEXT,
    "referenceImageUrl" TEXT,
    "lastAnalyzed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analysisVersion" TEXT NOT NULL DEFAULT '2.0',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedImage" (
    "id" TEXT NOT NULL,
    "blogId" TEXT,
    "imageUrl" TEXT NOT NULL,
    "imageType" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "brandData" JSONB NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeneratedImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BrandAnalysis_businessId_key" ON "BrandAnalysis"("businessId");

-- AddForeignKey
ALTER TABLE "BrandAnalysis" ADD CONSTRAINT "BrandAnalysis_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedImage" ADD CONSTRAINT "GeneratedImage_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "Blog"("id") ON DELETE SET NULL ON UPDATE CASCADE;
