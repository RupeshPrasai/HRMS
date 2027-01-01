-- CreateTable
CREATE TABLE "attendance_leaves" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "portion" TEXT NOT NULL,
    "leave_type" TEXT,
    "reason" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removed_at" TIMESTAMP(3),
    "removed_by" TEXT,

    CONSTRAINT "attendance_leaves_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "attendance_leaves_company_id_date_idx" ON "attendance_leaves"("company_id", "date");

-- CreateIndex
CREATE INDEX "attendance_leaves_employee_id_date_idx" ON "attendance_leaves"("employee_id", "date");

-- AddForeignKey
ALTER TABLE "attendance_leaves" ADD CONSTRAINT "attendance_leaves_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

