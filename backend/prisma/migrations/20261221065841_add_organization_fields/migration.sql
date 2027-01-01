-- AlterTable
ALTER TABLE "organizations" ADD COLUMN "abbreviation" TEXT;
ALTER TABLE "organizations" ADD COLUMN "administrator" TEXT;
ALTER TABLE "organizations" ADD COLUMN "established_on" DATETIME;
ALTER TABLE "organizations" ADD COLUMN "header_logo_url" TEXT;
ALTER TABLE "organizations" ADD COLUMN "industry_type" TEXT;
ALTER TABLE "organizations" ADD COLUMN "org_head" TEXT;
ALTER TABLE "organizations" ADD COLUMN "org_size" TEXT;
ALTER TABLE "organizations" ADD COLUMN "ownership" TEXT;
ALTER TABLE "organizations" ADD COLUMN "parent_company" TEXT;
ALTER TABLE "organizations" ADD COLUMN "registration_no" TEXT;
ALTER TABLE "organizations" ADD COLUMN "vat_pan_no" TEXT;
