-- AlterTable
ALTER TABLE "BrandAnalysis" ADD COLUMN     "faviconUrl" TEXT,
ADD COLUMN     "logoAltText" TEXT,
ADD COLUMN     "logoUrl" TEXT,
ALTER COLUMN "analysisVersion" SET DEFAULT '3.0';
