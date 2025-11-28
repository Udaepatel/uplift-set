-- AlterTable
ALTER TABLE "BlogImage" ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'scraped',
ADD COLUMN     "uploadedBy" TEXT;

-- CreateIndex
CREATE INDEX "BlogImage_source_idx" ON "BlogImage"("source");
