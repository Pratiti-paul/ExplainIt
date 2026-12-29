-- AlterTable
ALTER TABLE "Community" ADD COLUMN     "guidelines" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "removedFromCommunityAt" TIMESTAMP(3),
ADD COLUMN     "removedFromCommunityId" TEXT;

-- CreateIndex
CREATE INDEX "Question_removedFromCommunityId_idx" ON "Question"("removedFromCommunityId");

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_removedFromCommunityId_fkey" FOREIGN KEY ("removedFromCommunityId") REFERENCES "Community"("id") ON DELETE SET NULL ON UPDATE CASCADE;

