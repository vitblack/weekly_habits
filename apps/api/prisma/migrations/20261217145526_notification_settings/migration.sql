-- AlterTable
ALTER TABLE "User" ADD COLUMN     "quietEnd" TEXT,
ADD COLUMN     "quietStart" TEXT,
ADD COLUMN     "remindersEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "summaryEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "summaryTime" TEXT NOT NULL DEFAULT '20:00';
