-- AlterTable
ALTER TABLE "attendance_policies" ADD COLUMN     "limit_action" TEXT NOT NULL DEFAULT 'WARN',
ADD COLUMN     "max_consecutive_days" INTEGER,
ADD COLUMN     "max_shift_minutes" INTEGER,
ADD COLUMN     "max_week_minutes" INTEGER,
ADD COLUMN     "min_rest_minutes" INTEGER;

