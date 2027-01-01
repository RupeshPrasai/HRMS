-- AlterTable
ALTER TABLE "users" ADD COLUMN "must_change_password" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "users" ADD COLUMN "deactivated_at" DATETIME;
ALTER TABLE "users" ADD COLUMN "deactivation_reason" TEXT;
