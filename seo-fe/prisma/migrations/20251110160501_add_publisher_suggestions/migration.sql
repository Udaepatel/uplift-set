-- AlterTable
ALTER TABLE "GuestPostPublisher" ADD COLUMN     "isSuggested" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "suggestedAt" TIMESTAMP(3);
