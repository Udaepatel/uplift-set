-- CreateTable
CREATE TABLE "Plan" (
    "id" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "publishDate" TEXT NOT NULL,
    "publishTime" TEXT NOT NULL,
    "keywordDiffculty" TEXT NOT NULL,
    "keywordSearchVolumn" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);
