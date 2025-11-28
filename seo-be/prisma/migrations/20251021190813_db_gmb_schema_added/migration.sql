/*
  Warnings:

  - You are about to drop the column `businessAddress` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `businessCity` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `businessCountry` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `businessState` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `contentTone` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `preferredContentTypes` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `publishingFrequency` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `serviceArea` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `targetAudience` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the `GMBPost` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GMBReview` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GoogleMyBusiness` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."GMBPost" DROP CONSTRAINT "GMBPost_gmbId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GMBReview" DROP CONSTRAINT "GMBReview_gmbId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GoogleMyBusiness" DROP CONSTRAINT "GoogleMyBusiness_userId_fkey";

-- AlterTable
ALTER TABLE "Business" DROP COLUMN "businessAddress",
DROP COLUMN "businessCity",
DROP COLUMN "businessCountry",
DROP COLUMN "businessState",
DROP COLUMN "contentTone",
DROP COLUMN "preferredContentTypes",
DROP COLUMN "publishingFrequency",
DROP COLUMN "serviceArea",
DROP COLUMN "targetAudience";

-- AlterTable
ALTER TABLE "WordPressintegration" ALTER COLUMN "app_password" SET DATA TYPE TEXT;

-- DropTable
DROP TABLE "public"."GMBPost";

-- DropTable
DROP TABLE "public"."GMBReview";

-- DropTable
DROP TABLE "public"."GoogleMyBusiness";
