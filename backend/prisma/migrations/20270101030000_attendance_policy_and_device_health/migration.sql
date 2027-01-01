-- AlterTable
ALTER TABLE "attendance_devices" ADD COLUMN     "clock_checked_at" TIMESTAMP(3),
ADD COLUMN     "clock_offset_seconds" INTEGER,
ADD COLUMN     "online_since" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "attendance_punches" ADD COLUMN     "clock_offset_seconds" INTEGER;

-- CreateTable
CREATE TABLE "attendance_policies" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "daily_basis" TEXT NOT NULL DEFAULT 'DAILY_HOURS',
    "daily_after_minutes" INTEGER NOT NULL DEFAULT 480,
    "weekly_after_minutes" INTEGER,
    "week_starts_on" INTEGER NOT NULL DEFAULT 0,
    "min_overtime_minutes" INTEGER NOT NULL DEFAULT 0,
    "rounding_minutes" INTEGER NOT NULL DEFAULT 1,
    "holiday_work" TEXT NOT NULL DEFAULT 'OVERTIME',
    "day_off_work" TEXT NOT NULL DEFAULT 'OVERTIME',
    "stale_minutes" INTEGER NOT NULL DEFAULT 15,
    "offline_minutes" INTEGER NOT NULL DEFAULT 1440,
    "drift_minutes" INTEGER NOT NULL DEFAULT 5,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_policies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "attendance_policies_company_id_effective_from_key" ON "attendance_policies"("company_id", "effective_from");

-- AddForeignKey
ALTER TABLE "attendance_policies" ADD CONSTRAINT "attendance_policies_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

