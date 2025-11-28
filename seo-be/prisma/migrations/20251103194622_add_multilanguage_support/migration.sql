-- AlterTable
ALTER TABLE "Blog" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'en',
ADD COLUMN     "languageName" TEXT;

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "defaultLanguage" TEXT DEFAULT 'en',
ADD COLUMN     "supportedLanguages" TEXT[];
