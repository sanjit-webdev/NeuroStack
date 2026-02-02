/*
  Warnings:

  - The `status` column on the `Document` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "RagProcessingStatus" AS ENUM ('TEXT_EXTRACTION_PENDING', 'TEXT_EXTRACTION_PROCESSING', 'TEXT_EXTRACTION_COMPLETED', 'TEXT_EXTRACTION_FAILED', 'EMBEDDING_PENDING', 'EMBEDDING_PROCESSING', 'EMBEDDING_COMPLETED', 'EMBEDDING_FAILED');

-- AlterTable
ALTER TABLE "Document" DROP COLUMN "status",
ADD COLUMN     "status" "RagProcessingStatus" NOT NULL DEFAULT 'TEXT_EXTRACTION_PENDING';

-- DropEnum
DROP TYPE "ProcessingStatus";
