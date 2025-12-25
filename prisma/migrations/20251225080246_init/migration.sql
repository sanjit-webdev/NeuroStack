-- CreateTable
CREATE TABLE "AleroChatLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userEmail" TEXT,
    "userTier" TEXT NOT NULL,
    "requestText" TEXT NOT NULL,
    "requestCategory" TEXT,
    "requestLength" INTEGER NOT NULL,
    "modelUsed" TEXT NOT NULL,
    "providerLatencyMs" INTEGER NOT NULL,
    "responseText" TEXT NOT NULL,
    "responseLength" INTEGER NOT NULL,
    "totalLatencyMs" INTEGER NOT NULL,
    "success" BOOLEAN NOT NULL,
    "errorMessage" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "promptTokens" INTEGER NOT NULL,
    "responseTokens" INTEGER NOT NULL,
    "totalTokens" INTEGER NOT NULL,
    "requestCostUsd" DECIMAL(10,6) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AleroChatLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AleroChatLog_userId_idx" ON "AleroChatLog"("userId");

-- CreateIndex
CREATE INDEX "AleroChatLog_modelUsed_idx" ON "AleroChatLog"("modelUsed");

-- CreateIndex
CREATE INDEX "AleroChatLog_createdAt_idx" ON "AleroChatLog"("createdAt");
