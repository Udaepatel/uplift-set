/*
  Warnings:

  - Added the required column `blogPublishTimeId` to the `Blog` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Blog" ADD COLUMN     "blogPublishTimeId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "BlogPublishTime" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "title" TEXT NOT NULL,
    "time" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "blogId" TEXT NOT NULL,

    CONSTRAINT "BlogPublishTime_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "BlogPublishTime" ADD CONSTRAINT "BlogPublishTime_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "Blog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
