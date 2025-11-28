/*
  Warnings:

  - You are about to alter the column `app_password` on the `WordPressintegration` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(500)`.

*/
-- AlterTable
ALTER TABLE "WordPressintegration" ALTER COLUMN "app_password" SET DATA TYPE VARCHAR(500);
