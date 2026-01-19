/*
  Warnings:

  - Added the required column `status` to the `UsageLog` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "UsageLog" ADD COLUMN     "status" BOOLEAN NOT NULL;
