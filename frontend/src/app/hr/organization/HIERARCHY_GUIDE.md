# Organization Hierarchical Structure - Implementation Guide

## Overview
This guide explains how to handle multi-level company hierarchies with custom settings for each organizational unit type.

## Architecture Components

### 1. Data Model (`/src/types/organization.ts`)
- `OrganizationUnit`: Base interface for all organizational units
- Specific interfaces for each type: CompanySettings, DivisionSettings, etc.
- Recursive children structure for unlimited hierarchy levels
- Each unit has parent reference (parentId)

### 2. Navigation Components

#### OrganizationTree (`/src/components/OrganizationTree.tsx`)
- Sidebar tree view showing full organizational hierarchy
- Expandable nodes for each organizational unit
- Icons for each unit type (company 🏢, division 📊, etc.)
- Click to select and navigate to that unit's settings

#### OrganizationBreadcrumb (`/src/components/OrganizationBreadcrumb.tsx`)
- Shows current navigation path
- Color-coded by unit type
- Clickable items to navigate back up the hierarchy
- Example: Company > Division > Department

### 3. Settings Page Structure

```
/src/app/hr/organization/[orgId]/
├── company/           # Company settings
├── division/          # Division settings
├── department/        # Department settings
├── location/          # Location settings
├── business-unit/     # Business unit settings
├── cost-center/       # Cost center settings
└── job-family/        # Job family settings
```

### 4. Implementation Pattern

```typescript
// In your page component:

export default function OrganizationSettingsPage() {
  // 1. Fetch hierarchical data
  const [units, setUnits] = useState<OrganizationUnit[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<OrganizationSettings | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);

  // 2. When user clicks on a tree node
  const handleSelectUnit = (unit: OrganizationUnit) => {
    setSelectedUnit(unit);
    // Calculate breadcrumbs by traversing parent chain
    calculateBreadcrumbs(unit);
  };

  // 3. Show different form based on unit.type
  const renderSettingsForm = () => {
    switch (selectedUnit?.type) {
      case 'company':
        return <CompanySettingsForm data={selectedUnit} />;
      case 'division':
        return <DivisionSettingsForm data={selectedUnit} />;
      case 'department':
        return <DepartmentSettingsForm data={selectedUnit} />;
      // ... etc
      default:
        return null;
    }
  };

  return (
    <div>
      {/* Top Breadcrumb Navigation */}
      <OrganizationBreadcrumb 
        items={breadcrumbs} 
        onNavigate={handleSelectUnit} 
      />

      <div className="grid grid-cols-4 gap-6">
        {/* Sidebar Tree Navigation */}
        <div className="col-span-1">
          <OrganizationTree 
            units={units}
            onSelectUnit={handleSelectUnit}
            selectedUnitId={selectedUnit?.id}
          />
        </div>

        {/* Main Settings Form */}
        <div className="col-span-3">
          {selectedUnit && renderSettingsForm()}
        </div>
      </div>
    </div>
  );
}
```

## Key Features

### 1. Unlimited Hierarchy
- Each unit can have multiple children
- No depth limit (sub-company can have its own divisions, etc.)
- Parent-child relationship tracked via parentId

### 2. Custom Fields per Type
- Company: Logo, legal name, registration, etc.
- Division: Head of division, budget
- Department: Head, budget, location reference
- Location: Address, city, country
- Business Unit: Business head, budget
- Cost Center: Budget, manager
- Job Family: Number of roles

### 3. Easy Navigation
- Tree view for exploring hierarchy
- Breadcrumb for quick context
- Color-coded by unit type
- Expandable/collapsible nodes

### 4. Reusable Components
- Form templates for each type
- Settings can be shared across instances
- Toast notifications for all operations
- Confirmation dialogs for deletions

## Example Data Structure

```typescript
const organizationData: OrganizationUnit[] = [
  {
    id: '1',
    name: 'Siddharttha Business Group',
    code: 'SBGH',
    type: 'company',
    status: 'Active',
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
    children: [
      {
        id: '1-1',
        name: 'Hospitality Division',
        code: 'DIV-HOT',
        type: 'division',
        parentId: '1',
        status: 'Active',
        createdAt: '2024-01-01',
        updatedAt: '2024-01-01',
        children: [
          {
            id: '1-1-1',
            name: 'Operations Department',
            code: 'DEPT-OPS',
            type: 'department',
            parentId: '1-1',
            status: 'Active',
            createdAt: '2024-01-01',
            updatedAt: '2024-01-01',
            children: [
              {
                id: '1-1-1-1',
                name: 'Kathmandu Location',
                code: 'LOC-KTM',
                type: 'location',
                parentId: '1-1-1',
                status: 'Active',
                createdAt: '2024-01-01',
                updatedAt: '2024-01-01'
              }
            ]
          }
        ]
      }
    ]
  }
];
```

## Next Steps

1. Create individual settings form components for each type
2. Implement API endpoints for CRUD operations
3. Add permission checks based on user role and organizational level
4. Create dashboard/reports that aggregate data across hierarchy
5. Implement search/filter functionality for large organizations

## Benefits

✅ Scalable: Handle organizations of any size and complexity
✅ Flexible: Each unit type has custom fields
✅ Navigable: Easy to find and manage specific units
✅ Maintainable: Reusable components and consistent patterns
✅ User-friendly: Intuitive tree and breadcrumb navigation
