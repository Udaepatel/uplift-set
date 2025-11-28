/*
  Warnings:

  - A unique constraint covering the columns `[userId]` on the table `SitemapUrls` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userId` to the `SitemapUrls` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "SitemapUrls" ADD COLUMN     "userId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "SitemapUrls_userId_key" ON "SitemapUrls"("userId");

-- AddForeignKey
ALTER TABLE "SitemapUrls" ADD CONSTRAINT "SitemapUrls_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
