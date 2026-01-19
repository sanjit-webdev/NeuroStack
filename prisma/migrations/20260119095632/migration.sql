-- CreateTable
CREATE TABLE "MessageSummary" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageSummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MessageSummary_messageId_key" ON "MessageSummary"("messageId");

-- AddForeignKey
ALTER TABLE "MessageSummary" ADD CONSTRAINT "MessageSummary_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
