/*
  Warnings:

  - A unique constraint covering the columns `[wordpressIntegrationKey]` on the table `PublishingIntegration` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "PublishingIntegration" ADD COLUMN     "wordpressIntegrationKey" TEXT,
ADD COLUMN     "wordpressIntegrationKeyCreatedAt" TIMESTAMP(3),
ADD COLUMN     "wordpressIntegrationKeyLastUsedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "PublishingIntegration_wordpressIntegrationKey_key" ON "PublishingIntegration"("wordpressIntegrationKey");
