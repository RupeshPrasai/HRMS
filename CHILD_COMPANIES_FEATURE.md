# Child Companies Management Feature

## Overview
This feature allows you to manage multiple child companies within a parent company. When you view a parent company, you can see all its child companies and add new ones directly from that page.

## Features

### ✅ Implemented

1. **Backend API Endpoints** (in `backend/src/modules/organization/company/`)
   - `POST /organizations/:orgId/companies` - Create company (with optional parent_company_id)
   - `GET /organizations/:orgId/companies/:id/children` - Get child companies
   - `GET /organizations/:orgId/companies/:id/hierarchy` - Get full hierarchy tree
   - `GET /organizations/:orgId/companies/hierarchy/parent-companies` - Get root companies

2. **Frontend UI** (`frontend/src/app/hr/organization/[orgId]/company/[companyId]/page.tsx`)
   - Child Companies section on company detail page
   - Add Child Company form with fields:
     - Company Name *
     - Company Code *
     - Industry
     - Country
     - Email
     - Phone
     - Address
     - City
     - Description
   - Child companies displayed in a card list
   - View button to navigate to child company
   - Delete button to remove child company

3. **API Client Methods** (`frontend/src/lib/api.ts`)
   - `getChildCompanies(parentCompanyId)` - Fetch child companies
   - `getCompanyHierarchy(companyId)` - Fetch full hierarchy
   - `getParentCompanies(organizationId)` - Fetch parent companies
   - `deleteCompany(id)` - Delete a company

## How to Use

### Add a Child Company

1. Go to your parent company page
   - E.g., Siddharth Business Group

2. Click **"+ Add Child Company"** button

3. Fill in the form:
   - **Company Name**: "Siddharth Hotels Ltd"
   - **Company Code**: "SHL"
   - **Industry**: "Hotels / Resorts"
   - **Country**: "Nepal"
   - **Email**: "hotels@example.com"
   - **Phone**: "+977 1 XXXXXXX"
   - **Address**: Hotel address
   - **City**: "Kathmandu"
   - **Description**: "Hotel chain subsidiary"

4. Click **"Add Child Company"**

### View Child Company

- Click **"View"** button on any child company card
- This will take you to that child company's detail page
- From there, you can:
  - View its information
  - Add departments
  - Add its own child companies (sub-subsidiaries)
  - Add branches

### Delete Child Company

- Click **"Delete"** button on the child company card
- Confirm the deletion
- The child company will be removed
- The parent-child relationship is deleted (no cascading delete)

### Navigate Hierarchy

The hierarchy works like a tree:
```
Parent Company (Siddharth Business Group)
  └── Child Company 1 (Siddharth Hotels Ltd)
      └── Child Company 1.1 (Siddharth Luxury Hotels)
  └── Child Company 2 (Siddharth Resorts Ltd)
      └── Departments
      └── Branches
```

You can keep adding child companies at each level, creating as many levels as needed.

## UI Components

### Child Companies Card
Each child company is displayed as a card showing:
- Company name (clickable link)
- Code
- Industry (if available)
- Country (if available)
- City (if available)
- Description (if available)
- Action buttons: View, Delete

### Add Child Company Form
A collapsible form with the following fields:
- Company Name (required)
- Company Code (required)
- Industry
- Country
- Email
- Phone
- Address (textarea)
- City
- Description (textarea)

## Form Validation

Backend validates:
- ✓ Company name required
- ✓ Company code required
- ✓ Company code must be unique within organization
- ✓ Parent company must exist
- ✓ Parent company must be in same organization
- ✓ Prevents circular hierarchies (company can't be its own ancestor)

Frontend validates:
- ✓ Company name and code required before submission
- ✓ Error messages shown if validation fails

## API Request Examples

### Create Child Company
```bash
POST /organizations/{orgId}/companies
{
  "name": "Siddharth Hotels Ltd",
  "code": "SHL",
  "parent_company_id": "{parent-company-id}",
  "industry": "Hotels / Resorts",
  "country": "Nepal",
  "email": "hotels@example.com",
  "phone": "+977 1 XXXXXXX",
  "address": "...",
  "city": "Kathmandu"
}
```

### Get Child Companies
```bash
GET /organizations/{orgId}/companies/{parentId}/children
```

Response:
```json
[
  {
    "id": "child-1-id",
    "name": "Siddharth Hotels Ltd",
    "code": "SHL",
    "parent_company_id": "parent-id",
    "industry": "Hotels / Resorts",
    "country": "Nepal",
    "email": "hotels@example.com",
    "phone": "+977 1 XXXXXXX",
    "address": "...",
    "city": "Kathmandu",
    "child_companies": []
  }
]
```

### Delete Child Company
```bash
DELETE /organizations/{orgId}/companies/{childId}
```

## User Workflow

### Setting up Siddharth Group Structure

**Step 1**: Create Parent Company
- Go to Company Management
- Create "Siddharth Business Group" with code "SBGH"

**Step 2**: Add Child Companies
- Open "Siddharth Business Group" detail page
- Click "+ Add Child Company"
- Create "Siddharth Hotels Ltd" (SHL)
- Create "Siddharth Resorts Ltd" (SRL)
- Create "Siddharth Restaurants Ltd" (SRL2)

**Step 3**: Manage Each Child
- Click "View" on each child company
- Add departments, branches, locations
- Add more child companies if needed (sub-subsidiaries)

**Step 4**: View Full Hierarchy
- Use the hierarchy view to see structure
- Parent has visibility of all descendants
- Can manage at any level

## Permissions & Access Control (Future)

The following can be implemented:
- Parent company admin sees all child companies
- Child company admin sees only their company
- Role-based access to parent companies
- Audit trail of changes in hierarchy

## Common Use Cases

### Case 1: Hotel Chain
```
Siddharth Business Group (Parent)
├── Siddharth Hotels - Kathmandu (Child)
│   ├── Departments: Housekeeping, Accounting
│   └── Branches: Main, City Center
├── Siddharth Hotels - Pokhara (Child)
│   ├── Departments: Housekeeping, Accounting
│   └── Branches: Main
└── Siddharth Hotels - Bhaktapur (Child)
```

### Case 2: Multi-Brand Hospitality
```
Siddharth Group (Parent)
├── Siddharth Hotels Ltd (Child)
│   └── Departments, Branches
├── Siddharth Resorts Ltd (Child)
│   └── Departments, Branches
└── Siddharth Restaurants Ltd (Child)
    └── Departments, Branches
```

### Case 3: Hierarchical Management
```
Siddharth Business Group (Root)
├── Region - North (Child)
│   ├── Siddharth Hotels North (Grandchild)
│   └── Siddharth Resorts North (Grandchild)
└── Region - South (Child)
    ├── Siddharth Hotels South (Grandchild)
    └── Siddharth Resorts South (Grandchild)
```

## Error Handling

The UI handles various error scenarios:
- Failed to fetch company data → "Failed to fetch company data"
- Failed to create child company → "Failed to create child company"
- Failed to delete child company → "Failed to delete child company"
- Invalid parent company → Validation error from backend

All errors are displayed to the user in the error message area at the top of the page.

## Performance Considerations

- Child companies are fetched when viewing a company detail page
- Each child company card is a separate clickable link (no nested loading)
- Deletion is immediate without page reload (optimistic UI)
- Uses React state for local management
- API calls handled with async/await and proper error handling

## Browser Compatibility

- Works on all modern browsers
- Responsive design for desktop and tablet
- Mobile-friendly form layout
- Touch-friendly action buttons

## Testing Checklist

- [ ] Create parent company
- [ ] Add first child company
- [ ] Add second child company
- [ ] View child company details
- [ ] Add child to child company
- [ ] Delete child company
- [ ] Verify parent-child relationships in database
- [ ] Test with different data types (long names, special characters)
- [ ] Verify error handling
- [ ] Check mobile responsive design
