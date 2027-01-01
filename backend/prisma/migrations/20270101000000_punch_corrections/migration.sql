-- AlterTable
ALTER TABLE "attendance_punches" ADD COLUMN     "added_by" TEXT,
ADD COLUMN     "ignored_at" TIMESTAMP(3),
ADD COLUMN     "ignored_by" TEXT,
ADD COLUMN     "ignored_reason" TEXT,
ADD COLUMN     "reason" TEXT;

