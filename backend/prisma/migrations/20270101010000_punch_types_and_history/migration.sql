-- AlterTable
ALTER TABLE "attendance_punches" ADD COLUMN     "for_date" TEXT,
ADD COLUMN     "for_slot" INTEGER,
ADD COLUMN     "role" TEXT;

-- CreateTable
CREATE TABLE "attendance_punch_changes" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "punch_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "detail" TEXT,
    "reason" TEXT,
    "changed_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_punch_changes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "attendance_punch_changes_punch_id_idx" ON "attendance_punch_changes"("punch_id");

-- AddForeignKey
ALTER TABLE "attendance_punch_changes" ADD CONSTRAINT "attendance_punch_changes_punch_id_fkey" FOREIGN KEY ("punch_id") REFERENCES "attendance_punches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

