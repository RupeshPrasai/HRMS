// Organization Type Definitions

export type OrganizationUnitType = 
  | 'company' 
  | 'division' 
  | 'department' 
  | 'location' 
  | 'business-unit' 
  | 'cost-center' 
  | 'job-family';

export interface OrganizationUnit {
  id: string;
  name: string;
  code: string;
  type: OrganizationUnitType;
  parentId?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
  updatedAt: string;
  children?: OrganizationUnit[];
}

// Company-specific settings
export interface CompanySettings extends OrganizationUnit {
  type: 'company';
  legalName: string;
  abbreviation: string;
  ownership: string;
  organizationSize: string;
  industryType: string;
  registrationNumber: string;
  vatPanNo: string;
  administrator: string;
  establishedDate: string;
  description: string;
  country: string;
  headOfficeAddress: string;
  website: string;
  phoneNumber: string;
  email: string;
  logo?: string;
}

// Division-specific settings
export interface DivisionSettings extends OrganizationUnit {
  type: 'division';
  description?: string;
  headOfDivision?: string;
  budget?: number;
}

// Department-specific settings
export interface DepartmentSettings extends OrganizationUnit {
  type: 'department';
  description?: string;
  headOfDepartment?: string;
  budget?: number;
}

// Location-specific settings
export interface LocationSettings extends OrganizationUnit {
  type: 'location';
  address: string;
  city: string;
  country: string;
  phoneNumber?: string;
  email?: string;
}

// Business Unit-specific settings
export interface BusinessUnitSettings extends OrganizationUnit {
  type: 'business-unit';
  description?: string;
  businessHead?: string;
  budget?: number;
}

// Cost Center-specific settings
export interface CostCenterSettings extends OrganizationUnit {
  type: 'cost-center';
  description?: string;
  budget: number;
  costCenterManager?: string;
}

// Job Family-specific settings
export interface JobFamilySettings extends OrganizationUnit {
  type: 'job-family';
  description?: string;
  numberOfRoles?: number;
}

// Union type for all settings
export type OrganizationSettings = 
  | CompanySettings 
  | DivisionSettings 
  | DepartmentSettings 
  | LocationSettings 
  | BusinessUnitSettings 
  | CostCenterSettings 
  | JobFamilySettings;

// Breadcrumb item for navigation
export interface BreadcrumbItem {
  id: string;
  name: string;
  type: OrganizationUnitType;
  href: string;
}

// Organization context for current navigation
export interface OrganizationContext {
  currentUnit: OrganizationSettings | null;
  breadcrumbs: BreadcrumbItem[];
  path: string;
}
