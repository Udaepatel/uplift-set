-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "businessAddress" TEXT,
ADD COLUMN     "businessCity" TEXT,
ADD COLUMN     "businessCountry" TEXT,
ADD COLUMN     "businessState" TEXT,
ADD COLUMN     "contentTone" TEXT,
ADD COLUMN     "preferredContentTypes" TEXT[],
ADD COLUMN     "publishingFrequency" TEXT,
ADD COLUMN     "serviceArea" TEXT,
ADD COLUMN     "targetAudience" TEXT;
