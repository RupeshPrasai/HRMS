-- CreateTable
CREATE TABLE "add_employee_form_categories" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "add_employee_form_subcategories" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "add_employee_form_subcategories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "add_employee_form_categories" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "add_employee_form_fields" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subcategory_id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "field_type" TEXT NOT NULL DEFAULT 'text',
    "options" TEXT,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "builtin" BOOLEAN NOT NULL DEFAULT false,
    "on_form" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "add_employee_form_fields_subcategory_id_fkey" FOREIGN KEY ("subcategory_id") REFERENCES "add_employee_form_subcategories" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "add_employee_form_categories_name_key" ON "add_employee_form_categories"("name");

-- CreateIndex
CREATE INDEX "add_employee_form_subcategories_category_id_idx" ON "add_employee_form_subcategories"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "add_employee_form_subcategories_category_id_name_key" ON "add_employee_form_subcategories"("category_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "add_employee_form_fields_key_key" ON "add_employee_form_fields"("key");

-- CreateIndex
CREATE INDEX "add_employee_form_fields_subcategory_id_idx" ON "add_employee_form_fields"("subcategory_id");

