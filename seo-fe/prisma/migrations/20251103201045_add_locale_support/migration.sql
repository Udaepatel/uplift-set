-- AlterTable
ALTER TABLE "Blog" ADD COLUMN     "locale" TEXT NOT NULL DEFAULT 'en-US',
ADD COLUMN     "localeName" TEXT;
