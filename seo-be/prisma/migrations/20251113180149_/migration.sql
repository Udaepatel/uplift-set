-- CreateTable
CREATE TABLE "BlogImage" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "imageAlt" TEXT,
    "blogUrl" TEXT,
    "blogTitle" TEXT,
    "imageType" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "isSelected" BOOLEAN NOT NULL DEFAULT false,
    "extractedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlogImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BlogImage_businessId_idx" ON "BlogImage"("businessId");

-- CreateIndex
CREATE INDEX "BlogImage_isSelected_idx" ON "BlogImage"("isSelected");

-- CreateIndex
CREATE INDEX "BlogImage_blogUrl_idx" ON "BlogImage"("blogUrl");

-- AddForeignKey
ALTER TABLE "BlogImage" ADD CONSTRAINT "BlogImage_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
