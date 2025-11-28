/*
  Warnings:

  - You are about to drop the column `blogPublishTimeId` on the `Blog` table. All the data in the column will be lost.
  - You are about to drop the `BlogPublishTime` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `blogPublishDate` to the `Blog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `blogPublishTime` to the `Blog` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."BlogPublishTime" DROP CONSTRAINT "BlogPublishTime_blogId_fkey";

-- AlterTable
ALTER TABLE "Blog" DROP COLUMN "blogPublishTimeId",
ADD COLUMN     "blogPublishDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "blogPublishTime" TIMESTAMP(3) NOT NULL;

-- DropTable
DROP TABLE "public"."BlogPublishTime";
