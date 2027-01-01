-- CreateTable
CREATE TABLE "fiscal_years" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "start_date" DATETIME NOT NULL,
    "end_date" DATETIME NOT NULL,
    "applicable_from" DATETIME NOT NULL,
    "applicable_to" DATETIME NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Global',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "fiscal_years_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "fiscal_year_months" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fiscal_year_id" TEXT NOT NULL,
    "month_no" INTEGER NOT NULL,
    "display_name" TEXT NOT NULL,
    "start_date" DATETIME NOT NULL,
    "end_date" DATETIME NOT NULL,
    CONSTRAINT "fiscal_year_months_fiscal_year_id_fkey" FOREIGN KEY ("fiscal_year_id") REFERENCES "fiscal_years" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "fiscal_years_organization_id_idx" ON "fiscal_years"("organization_id");

-- CreateIndex
CREATE INDEX "fiscal_year_months_fiscal_year_id_idx" ON "fiscal_year_months"("fiscal_year_id");
