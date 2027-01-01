-- AlterTable
ALTER TABLE "departments" ADD COLUMN "budget_owner_id" TEXT REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "departments" ADD COLUMN "department_type" TEXT;
ALTER TABLE "departments" ADD COLUMN "contact_email" TEXT;
ALTER TABLE "departments" ADD COLUMN "contact_phone" TEXT;
ALTER TABLE "departments" ADD COLUMN "notes" TEXT;
