-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "generationCompletedAt" TIMESTAMP(3),
ADD COLUMN     "generationStartedAt" TIMESTAMP(3),
ADD COLUMN     "generationStatus" TEXT NOT NULL DEFAULT 'pending';
