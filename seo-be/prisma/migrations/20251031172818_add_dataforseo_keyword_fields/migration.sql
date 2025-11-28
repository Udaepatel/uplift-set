-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "keywordCTR" DOUBLE PRECISION,
ADD COLUMN     "keywordClicks" INTEGER,
ADD COLUMN     "keywordCompetition" DOUBLE PRECISION,
ADD COLUMN     "keywordCpc" DOUBLE PRECISION,
ADD COLUMN     "keywordDataUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "keywordHighTopOfPageBid" DOUBLE PRECISION,
ADD COLUMN     "keywordImpressions" INTEGER,
ADD COLUMN     "keywordLowTopOfPageBid" DOUBLE PRECISION,
ADD COLUMN     "keywordMonthlySearches" INTEGER,
ADD COLUMN     "keywordTrend" JSONB;
