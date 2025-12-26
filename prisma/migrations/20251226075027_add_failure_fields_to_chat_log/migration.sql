-- AlterTable
ALTER TABLE "AleroChatLog" ADD COLUMN     "blockedKeyword" TEXT,
ADD COLUMN     "failureType" TEXT,
ADD COLUMN     "wasProviderCalled" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "AleroChatLog_success_idx" ON "AleroChatLog"("success");

-- CreateIndex
CREATE INDEX "AleroChatLog_failureType_idx" ON "AleroChatLog"("failureType");
