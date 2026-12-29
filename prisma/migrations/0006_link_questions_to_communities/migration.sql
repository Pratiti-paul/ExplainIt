-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "communityId" TEXT;

-- CreateIndex
CREATE INDEX "Question_communityId_idx" ON "Question"("communityId");

-- CreateIndex
CREATE INDEX "Question_communityId_createdAt_idx" ON "Question"("communityId", "createdAt");

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE SET NULL ON UPDATE CASCADE;

