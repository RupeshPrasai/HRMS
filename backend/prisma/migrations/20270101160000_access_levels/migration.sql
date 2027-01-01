-- CreateTable
CREATE TABLE "access_levels" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "access" TEXT NOT NULL DEFAULT '{}',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "access_level_members" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employee_id" TEXT NOT NULL,
    "level_id" TEXT NOT NULL,
    CONSTRAINT "access_level_members_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "access_levels" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "access_level_members_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "access_level_members_employee_id_key" ON "access_level_members"("employee_id");

-- CreateIndex
CREATE INDEX "access_level_members_level_id_idx" ON "access_level_members"("level_id");
