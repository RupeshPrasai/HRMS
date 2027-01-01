-- AlterTable
ALTER TABLE "holidays" ADD COLUMN "end_date" DATETIME;
ALTER TABLE "holidays" ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "holidays" ADD COLUMN "audience" TEXT;
ALTER TABLE "holidays" ADD COLUMN "pay" TEXT;
