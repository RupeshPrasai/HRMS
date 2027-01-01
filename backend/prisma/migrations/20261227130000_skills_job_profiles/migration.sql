-- CreateTable
CREATE TABLE "skills" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organization_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "skill_type" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "keywords" TEXT,
    "skill_family" TEXT,
    "subcategory" TEXT,
    "related_skill_id" TEXT,
    "skill_owner" TEXT,
    "proficiency_scale" INTEGER NOT NULL DEFAULT 5,
    "proficiency_levels" TEXT NOT NULL,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "required_for_recruitment" BOOLEAN NOT NULL DEFAULT false,
    "certification_required" BOOLEAN NOT NULL DEFAULT false,
    "periodic_reassessment" BOOLEAN NOT NULL DEFAULT false,
    "assessment_method" TEXT,
    "review_frequency" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "effective_from" DATETIME,
    "is_critical" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "skills_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "skills_related_skill_id_fkey" FOREIGN KEY ("related_skill_id") REFERENCES "skills" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "job_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organization_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "job_family" TEXT,
    "job_level" TEXT,
    "employment_type" TEXT NOT NULL DEFAULT 'Full-time',
    "summary" TEXT NOT NULL,
    "responsibilities" TEXT,
    "qualifications" TEXT,
    "min_experience" INTEGER,
    "max_experience" INTEGER,
    "reports_to" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "effective_from" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "job_profiles_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "job_profile_skills" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "job_profile_id" TEXT NOT NULL,
    "skill_id" TEXT NOT NULL,
    "required_level" INTEGER NOT NULL DEFAULT 1,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "job_profile_skills_job_profile_id_fkey" FOREIGN KEY ("job_profile_id") REFERENCES "job_profiles" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "job_profile_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "skills_organization_id_idx" ON "skills"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "skills_organization_id_code_key" ON "skills"("organization_id", "code");

-- CreateIndex
CREATE INDEX "job_profiles_organization_id_idx" ON "job_profiles"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_profiles_organization_id_code_key" ON "job_profiles"("organization_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "job_profile_skills_job_profile_id_skill_id_key" ON "job_profile_skills"("job_profile_id", "skill_id");

