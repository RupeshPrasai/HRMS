// Shape of the Add Employee form catalog. The catalog itself is stored in the database and loaded from the API.

export interface CatalogField {
  id: string;
  key: string;
  label: string;
  field_type: 'text' | 'email' | 'number' | 'date' | 'select' | 'area' | 'file';
  options: string[];
  required: boolean;
  /** Always on the form. */
  locked: boolean;
  /** Maps to an employee column; otherwise the value is kept in the employee's details. */
  builtin: boolean;
  /** Shown on the Add Employee form. */
  on_form: boolean;
  sort_order: number;
}

export interface CatalogSubcategory {
  id: string;
  name: string;
  fields: CatalogField[];
}

export interface CatalogCategory {
  id: string;
  name: string;
  subcategories: CatalogSubcategory[];
}

export const allFields = (catalog: CatalogCategory[]): CatalogField[] => catalog.flatMap((c) => c.subcategories.flatMap((s) => s.fields));

/** Catalog field -> employee column. Any other field is kept in the employee's details, under its key. */
export const COLUMN_FOR: Record<string, string> = {
  employee_id: 'employee_id',
  first_name: 'first_name',
  middle_name: 'middle_name',
  last_name: 'last_name',
  gender: 'gender',
  birth_date: 'date_of_birth',
  street1: 'permanent_address',
  city: 'permanent_city',
  province: 'permanent_state',
  postal_code: 'permanent_postal',
  country: 'permanent_country',
  work_phone: 'office_phone',
  mobile_phone: 'mobile',
  home_phone: 'phone',
  work_email: 'office_email',
  home_email: 'personal_email',
  hire_date: 'joined_date',
  employment_status: 'employment_status',
  job_title: 'job_title',
  reports_to_id: 'reporting_to_id',
  company_id: 'company_id',
  department_id: 'department_id',
  location: 'work_location',
};

/**
 * Required on both forms: every field chosen in Customize, plus the fields the catalog marks required.
 * Employee # is generated when left blank, and one of the two emails is enough.
 */
export const isMandatory = (f: CatalogField): boolean => f.required || (f.on_form && !['employee_id', 'work_email', 'home_email'].includes(f.key));

// Some sections are laid out in rows rather than the usual grid. Each entry is a row of [field key, width].
const SECTION_LAYOUTS: [string, string][][][] = [
  // Address
  [[['street1', 'sm:w-96']], [['street2', 'sm:w-96']], [['city', 'sm:w-44'], ['province', 'sm:w-44'], ['postal_code', 'sm:w-44']], [['country', 'sm:w-72']]],
  // Contact
  [[['work_phone', 'sm:w-52'], ['work_phone_ext', 'sm:w-24']], [['mobile_phone', 'sm:w-52']], [['home_phone', 'sm:w-52']], [['work_email', 'sm:w-96']], [['home_email', 'sm:w-96']]],
  // Social links
  [[['linkedin_url', 'sm:w-72']], [['twitter_feed', 'sm:w-72']], [['social_links_facebook_url', 'sm:w-72']]],
  // Potential bonus
  [[['potential_bonus_annual_percentage', 'sm:w-36']], [['potential_bonus_annual_amount', 'sm:w-56']]],
];

/** Rows of a section with its own layout, or null for the others. Fields added later get rows of their own. */
export function sectionRows<T>(fields: T[], keyOf: (f: T) => string): { field: T; width: string }[][] | null {
  const layout = SECTION_LAYOUTS.find((rows) => rows.flat().some(([key]) => fields.some((f) => keyOf(f) === key)));
  if (!layout) return null;
  const known = layout.flat().map(([key]) => key);
  const rows = layout.map((row) => row.flatMap(([key, width]) => fields.filter((f) => keyOf(f) === key).map((field) => ({ field, width: `w-full ${width}` }))));
  const rest = fields.filter((f) => !known.includes(keyOf(f))).map((field) => [{ field, width: 'w-full sm:w-96' }]);
  return [...rows, ...rest].filter((row) => row.length);
}
