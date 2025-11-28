-- CreateTable
CREATE TABLE "Backlinks" (
    "id" TEXT NOT NULL,
    "sourceBlogUrl" TEXT NOT NULL,
    "sourceBusinessId" TEXT NOT NULL,
    "referredBlogUrl" TEXT NOT NULL,
    "referredBusinessId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Backlinks_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Backlinks" ADD CONSTRAINT "Backlinks_referredBusinessId_fkey" FOREIGN KEY ("referredBusinessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
