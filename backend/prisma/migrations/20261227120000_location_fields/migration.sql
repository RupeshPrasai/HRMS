-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_locations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "company_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "location_type" TEXT NOT NULL,
    "location_group" TEXT,
    "geo_zone" TEXT,
    "country" TEXT NOT NULL,
    "street_address" TEXT,
    "address_line2" TEXT,
    "state" TEXT,
    "district" TEXT,
    "city" TEXT,
    "ward_number" TEXT,
    "postal_code" TEXT,
    "latitude" REAL,
    "longitude" REAL,
    "email" TEXT,
    "phone" TEXT,
    "contact_person_id" TEXT,
    "location_manager_id" TEXT,
    "time_zone" TEXT NOT NULL DEFAULT 'UTC',
    "weekly_hours" REAL,
    "working_days" TEXT,
    "cost_center_id" TEXT,
    "notes" TEXT,
    "effective_start" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_end" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "locations_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "locations_location_manager_id_fkey" FOREIGN KEY ("location_manager_id") REFERENCES "employees" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "locations_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_locations" ("id","company_id","code","name","location_type","country","street_address","state","district","city","postal_code","latitude","longitude","email","phone","contact_person_id","location_manager_id","time_zone","cost_center_id","effective_start","effective_end","status","created_by","created_at","updated_at")
SELECT "id","company_id","code","name","location_type","country","street_address","state","district","city","postal_code","latitude","longitude","email","phone","contact_person_id",
       (SELECT e."id" FROM "employees" e WHERE e."id" = l."location_manager_id"),
       "time_zone","cost_center_id","effective_start","effective_end","status","created_by","created_at","updated_at"
FROM "locations" l;
DROP TABLE "locations";
ALTER TABLE "new_locations" RENAME TO "locations";
CREATE UNIQUE INDEX "locations_company_id_code_key" ON "locations"("company_id", "code");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
