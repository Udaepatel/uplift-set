/*
  Warnings:

  - You are about to drop the column `generationCompletedAt` on the `Plan` table. All the data in the column will be lost.
  - You are about to drop the column `generationStartedAt` on the `Plan` table. All the data in the column will be lost.
  - You are about to drop the column `generationStatus` on the `Plan` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Plan" DROP COLUMN "generationCompletedAt",
DROP COLUMN "generationStartedAt",
DROP COLUMN "generationStatus";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "keywordGenerationCompletedAt" TIMESTAMP(3),
ADD COLUMN     "keywordGenerationStartedAt" TIMESTAMP(3),
ADD COLUMN     "keywordGenerationStatus" TEXT NOT NULL DEFAULT 'idle';
