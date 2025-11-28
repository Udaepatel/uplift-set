/*
  Warnings:

  - You are about to drop the column `isUsed` on the `Plan` table. All the data in the column will be lost.
  - You are about to drop the column `keywordCategory` on the `Plan` table. All the data in the column will be lost.
  - You are about to drop the column `keywordIntent` on the `Plan` table. All the data in the column will be lost.
  - You are about to drop the column `similarityScore` on the `Plan` table. All the data in the column will be lost.
  - You are about to drop the column `usedAt` on the `Plan` table. All the data in the column will be lost.
  - You are about to drop the column `keywordGenerationCompletedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `keywordGenerationStartedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `keywordGenerationStatus` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `BrandAnalysis` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GeneratedImage` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."BrandAnalysis" DROP CONSTRAINT "BrandAnalysis_businessId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GeneratedImage" DROP CONSTRAINT "GeneratedImage_blogId_fkey";

-- AlterTable
ALTER TABLE "Plan" DROP COLUMN "isUsed",
DROP COLUMN "keywordCategory",
DROP COLUMN "keywordIntent",
DROP COLUMN "similarityScore",
DROP COLUMN "usedAt";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "keywordGenerationCompletedAt",
DROP COLUMN "keywordGenerationStartedAt",
DROP COLUMN "keywordGenerationStatus";

-- DropTable
DROP TABLE "public"."BrandAnalysis";

-- DropTable
DROP TABLE "public"."GeneratedImage";
