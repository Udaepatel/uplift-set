-- CreateTable
CREATE TABLE "WordPressintegration" (
    "id" TEXT NOT NULL,
    "websiteUrl" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "app_password" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "WordPressintegration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WordPressintegration_userId_key" ON "WordPressintegration"("userId");

-- AddForeignKey
ALTER TABLE "WordPressintegration" ADD CONSTRAINT "WordPressintegration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
