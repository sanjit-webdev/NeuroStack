/*
  Warnings:

  - The values [OPENAI] on the enum `AiProvider` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "AiProvider_new" AS ENUM ('CHATGPT', 'GEMINI', 'CLAUDE');
ALTER TABLE "Message" ALTER COLUMN "provider" TYPE "AiProvider_new" USING ("provider"::text::"AiProvider_new");
ALTER TABLE "UsageLog" ALTER COLUMN "provider" TYPE "AiProvider_new" USING ("provider"::text::"AiProvider_new");
ALTER TYPE "AiProvider" RENAME TO "AiProvider_old";
ALTER TYPE "AiProvider_new" RENAME TO "AiProvider";
DROP TYPE "public"."AiProvider_old";
COMMIT;

-- DropIndex
DROP INDEX "UsageLog_messageId_key";
