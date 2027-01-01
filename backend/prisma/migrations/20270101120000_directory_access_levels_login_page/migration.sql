-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deactivated_at" TIMESTAMP(3),
ADD COLUMN     "deactivation_reason" TEXT,
ADD COLUMN     "middle_name" TEXT,
ADD COLUMN     "must_change_password" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "directory_settings" (
    "id" TEXT NOT NULL,
    "config" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "directory_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_levels" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "access" TEXT NOT NULL DEFAULT '{}',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "access_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_level_members" (
    "id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "level_id" TEXT NOT NULL,

    CONSTRAINT "access_level_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_page_settings" (
    "id" TEXT NOT NULL,
    "config" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "login_page_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "access_level_members_employee_id_key" ON "access_level_members"("employee_id");

-- CreateIndex
CREATE INDEX "access_level_members_level_id_idx" ON "access_level_members"("level_id");

-- AddForeignKey
ALTER TABLE "access_level_members" ADD CONSTRAINT "access_level_members_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "access_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_level_members" ADD CONSTRAINT "access_level_members_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

