-- AlterTable
ALTER TABLE "Blog" ADD COLUMN     "seoScore" INTEGER;

-- AlterTable
ALTER TABLE "GuestPostCampaign" ADD COLUMN     "autoApprovePublishers" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "autoCreateSubmissions" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "autoGeneratePitch" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "autoPitchDelayHours" INTEGER DEFAULT 0,
ADD COLUMN     "autoSendPitch" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maxSubmissionsPerDay" INTEGER DEFAULT 5;
