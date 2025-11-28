-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "isUsed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "keywordCategory" TEXT,
ADD COLUMN     "keywordIntent" TEXT,
ADD COLUMN     "similarityScore" DOUBLE PRECISION,
ADD COLUMN     "usedAt" TIMESTAMP(3);
