-- AlterTable
ALTER TABLE "GuestPostPublisher" ADD COLUMN     "aiConfidenceScore" DOUBLE PRECISION,
ADD COLUMN     "aiExtractedGuidelines" TEXT,
ADD COLUMN     "discoveryMetadata" JSONB,
ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastDiscoveredAt" TIMESTAMP(3),
ADD COLUMN     "verificationMethod" TEXT;
