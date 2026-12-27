# Company Hierarchy Implementation Guide

## Overview
This document describes the multi-level company hierarchy feature that allows organizations to structure companies in a parent-child relationship.

## Architecture

### Database Schema (Prisma)
Added to the `Company` model:
- `parent_company_id` (String, optional): Reference to parent company
- `parent_company` (relation): Many-to-one relationship to parent Company
- `child_companies` (relation): One-to-many relationship to child Companies

### Structure
```
Organization
  └── Company (Parent)
       ├── Company (Child 1)
       │   └── Company (Grandchild)
       ├── Company (Child 2)
       │   ├── Branches
       │   ├── Departments
       │   ├── Divisions
       │   └── Locations
```

## Backend Implementation

### 1. Database Migration
**File**: `backend/prisma/migrations/20261225155523_add_company_hierarchy/migration.sql`

Changes:
- Added `parent_company_id` column to `companies` table
- Added index on `parent_company_id` for performance

### 2. DTOs Updated
**File**: `backend/src/modules/organization/company/dto/create-company.dto.ts`

Added field:
```typescript
@IsOptional()
@IsString()
parent_company_id?: string;
```

### 3. Company Service Enhancements
**File**: `backend/src/modules/organization/company/company.service.ts`

New Methods:
- `getHierarchy(companyId)` - Returns complete hierarchy tree with all descendants
- `getParentCompanies(organizationId)` - Returns root-level parent companies
- `getChildCompanies(parentCompanyId)` - Returns direct children of a company
- `isDescendantOf(ancestorId, companyId)` - Validates circular hierarchy prevention

Validations Added:
- Prevents creating circular hierarchies
- Ensures parent company belongs to same organization
- Validates parent company exists before assignment

### 4. Company Controller New Endpoints
**File**: `backend/src/modules/organization/company/company.controller.ts`

New Routes:
- `GET /organizations/:organizationId/companies/hierarchy/parent-companies` - Get all parent companies
- `GET /organizations/:organizationId/companies/:id/hierarchy` - Get company tree with all descendants
- `GET /organizations/:organizationId/companies/:id/children` - Get direct child companies

## API Usage Examples

### Create Parent Company
```bash
POST /organizations/{orgId}/companies
{
  "name": "Siddharth Business Group",
  "code": "SBGH",
  "industry": "Hospitality",
  "country": "Nepal"
}
```

### Create Child Company
```bash
POST /organizations/{orgId}/companies
{
  "name": "Siddharth Hotels Ltd",
  "code": "SHL",
  "parent_company_id": "{parent-company-uuid}",
  "industry": "Hotels",
  "country": "Nepal"
}
```

### Get Company Hierarchy
```bash
GET /organizations/{orgId}/companies/{companyId}/hierarchy
```

Response:
```json
{
  "id": "cid1",
  "name": "Siddharth Business Group",
  "code": "SBGH",
  "parent_company_id": null,
  "child_companies": [
    {
      "id": "cid2",
      "name": "Siddharth Hotels Ltd",
      "parent_company_id": "cid1",
      "child_companies": []
    }
  ]
}
```

### Get All Parent Companies
```bash
GET /organizations/{orgId}/companies/hierarchy/parent-companies
```

Returns all companies without a parent (root level).

### Get Child Companies
```bash
GET /organizations/{orgId}/companies/{parentId}/children
```

Returns only direct children of specified company.

## Frontend Integration (Next Steps)

### Update Company Form Component
1. Replace text input for "Parent Company" with a dropdown/select component
2. Fetch list of available parent companies from API
3. Add validation to prevent selecting descendant as parent

### Create Hierarchy Viewer Component
1. Display tree structure of companies
2. Show expand/collapse for child companies
3. Add ability to drag-drop to reorganize hierarchy

### Add Hierarchy Page
Create new page at `/admin/setup/company-hierarchy` to visualize and manage the complete hierarchy.

## Features

### ✅ Completed
- Database schema with parent-child relationships
- Backend service methods for hierarchy operations
- Circular hierarchy prevention
- Cross-organization validation
- API endpoints for hierarchy queries
- Automatic includes of related companies in responses

### 🔄 In Progress
- Frontend form integration
- Hierarchy visualization component

### 📋 Planned
- Bulk hierarchy updates
- Hierarchy versioning/audit log
- Permission inheritance based on hierarchy
- Reporting on hierarchical structures
- Data rollup (e.g., total employees by parent company)

## Validation Rules

1. **Parent must exist**: Cannot assign non-existent company as parent
2. **Same organization**: Parent must belong to same organization as child
3. **No circular hierarchy**: A company cannot be its own ancestor (prevents loops)
4. **Code uniqueness**: Company codes must be unique within organization
5. **Cascading deletes**: Deleting parent does NOT delete children (parent_company_id becomes null)

## Usage Recommendations

### Setting up Siddharth Business Group Hierarchy
```
1. Create parent company:
   - Name: "Siddharth Business Group"
   - Code: "SBGH"
   - Leave parent_company_id empty

2. Create child companies:
   - "Siddharth Hotels Ltd" (parent_id: SBGH)
   - "Siddharth Resorts Ltd" (parent_id: SBGH)
   - "Siddharth Restaurants Ltd" (parent_id: SBGH)

3. Within each child company:
   - Add Divisions (Operations, Finance, etc.)
   - Add Departments (HR, Accounting, etc.)
   - Add Locations (branch offices)
   - Add Cost Centers

4. Create employees under appropriate companies
```

## Performance Considerations

- Indices created on `parent_company_id` for fast lookups
- Use `getChildCompanies()` for direct children only (faster)
- Use `getHierarchy()` for complete tree (recursive - consider depth)
- Circular hierarchy check only validates on update, not on every query

## Migration Notes

If you have existing data:
1. Run: `npx prisma migrate deploy`
2. All existing companies will have `parent_company_id = null`
3. No data loss - all existing relationships preserved
4. Manually assign parent companies as needed
