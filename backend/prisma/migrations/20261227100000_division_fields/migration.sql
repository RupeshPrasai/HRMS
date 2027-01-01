-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_divisions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "company_id" TEXT NOT NULL,
    "business_unit_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "head_id" TEXT,
    "budget_owner_id" TEXT,
    "default_location_id" TEXT,
    "cost_center_id" TEXT,
    "division_type" TEXT,
    "contact_email" TEXT,
    "contact_phone" TEXT,
    "notes" TEXT,
    "effective_start" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_end" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "divisions_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "divisions_business_unit_id_fkey" FOREIGN KEY ("business_unit_id") REFERENCES "business_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "divisions_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "divisions" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "divisions_head_id_fkey" FOREIGN KEY ("head_id") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "divisions_budget_owner_id_fkey" FOREIGN KEY ("budget_owner_id") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "divisions_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_divisions" ("id","company_id","business_unit_id","parent_id","name","code","description","head_id","default_location_id","cost_center_id","effective_start","effective_end","status","created_by","created_at","updated_at")
SELECT "id","company_id","business_unit_id","parent_id","name","code","description",
       (SELECT e."id" FROM "employees" e WHERE e."id" = d."head_id"),
       "default_location_id","cost_center_id","effective_start","effective_end","status","created_by","created_at","updated_at"
FROM "divisions" d WHERE "business_unit_id" IS NOT NULL;
DROP TABLE "divisions";
ALTER TABLE "new_divisions" RENAME TO "divisions";
CREATE INDEX "divisions_parent_id_idx" ON "divisions"("parent_id");
CREATE INDEX "divisions_business_unit_id_idx" ON "divisions"("business_unit_id");
CREATE UNIQUE INDEX "divisions_company_id_code_key" ON "divisions"("company_id", "code");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
