-- AlterTable
ALTER TABLE "companies" ADD COLUMN "parent_company_id" TEXT;

-- CreateIndex
CREATE INDEX "companies_parent_company_id_idx" ON "companies"("parent_company_id");
