/*
  Warnings:

  - You are about to drop the column `brandKeywords` on the `BrandAnalysis` table. All the data in the column will be lost.
  - You are about to drop the column `existingImages` on the `BrandAnalysis` table. All the data in the column will be lost.
  - You are about to drop the column `imageStyle` on the `BrandAnalysis` table. All the data in the column will be lost.
  - You are about to drop the column `logoUrl` on the `BrandAnalysis` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "BrandAnalysis" DROP COLUMN "brandKeywords",
DROP COLUMN "existingImages",
DROP COLUMN "imageStyle",
DROP COLUMN "logoUrl",
ALTER COLUMN "analysisVersion" SET DEFAULT '2.0';
