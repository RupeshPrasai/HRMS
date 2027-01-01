-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_business_units" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organization_id" TEXT NOT NULL,
    "scope_type" TEXT NOT NULL DEFAULT 'COMPANY',
    "company_id" TEXT,
    "parent_id" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "head_id" TEXT,
    "contact_email" TEXT,
    "contact_phone" TEXT,
    "notes" TEXT,
    "effective_start" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_end" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "business_units_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "business_units_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "business_units_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "business_units" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "business_units_head_id_fkey" FOREIGN KEY ("head_id") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_business_units" ("id","organization_id","scope_type","company_id","name","code","description","head_id","effective_start","effective_end","status","created_by","created_at","updated_at")
SELECT b."id", c."organization_id", 'COMPANY', b."company_id", b."name", b."code", b."description",
       (SELECT e."id" FROM "employees" e WHERE e."id" = b."head_id"),
       b."effective_start", b."effective_end", b."status", b."created_by", b."created_at", b."updated_at"
FROM "business_units" b JOIN "companies" c ON c."id" = b."company_id";
DROP TABLE "business_units";
ALTER TABLE "new_business_units" RENAME TO "business_units";
CREATE INDEX "business_units_company_id_idx" ON "business_units"("company_id");
CREATE INDEX "business_units_parent_id_idx" ON "business_units"("parent_id");
CREATE UNIQUE INDEX "business_units_organization_id_code_key" ON "business_units"("organization_id", "code");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
