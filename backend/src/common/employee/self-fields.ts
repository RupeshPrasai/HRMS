// Which employee fields a person may change on their own record, from their access level.
// The column names and keys follow the Add Employee form (frontend: employees/new/form-fields.ts, COLUMN_FOR).
// Keep both in step when a form column is added.

export const FIELD_ACCESS_VALUES = ['none', 'view', 'edit', 'edit-approval'] as const;

/** Form key -> database column, where they differ. */
const COLUMN_FOR: Record<string, string> = {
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

const KEY_FOR_COLUMN: Record<string, string> = {
  ...Object.fromEntries(Object.entries(COLUMN_FOR).map(([key, column]) => [column, key])),
  // The form keeps the current address the same as the permanent one.
  current_address: 'street1',
  current_city: 'city',
  current_state: 'province',
  current_postal: 'postal_code',
  current_country: 'country',
};
/** Keys stored in `details` under another name. */
const KEY_FOR_DETAIL: Record<string, string> = { work_extension: 'work_phone_ext' };
/** Lists with "Add" buttons -> the form fields each stands for (frontend: OLD_FIELDS and the FORM_FIELDS of each list). */
const fields = (prefix: string, names: string) => names.split(' ').map((name) => prefix + name);
const LIST_FIELDS: Record<string, string[]> = {
  education: fields('education_', 'college degree major gpa start_date end_date'),
  visas: fields('visa_information_', 'visa issuing_country issued expiration note'),
  licenses: fields('drivers_license_details_', 'license_no issue_date expiry_date code vehicle_registration'),
  experience: fields('previous_work_experience_', 'start_date end_date company major_responsibilities'),
  emergency_contact_list: fields('emergency_', 'name relationship work_phone work_ext home_phone mobile_phone email street_1 street_2 city state zip_code country'),
  training_list: fields('completed_', 'title category cost credits hours instructor notes'),
};
/** What an unlisted field is worth to the person: they can see it, not change it. */
export const accessOf = (access: Record<string, string> | null, key: string): string => access?.[key] ?? 'view';

const text = (value: unknown): string => (value instanceof Date ? value.toISOString().slice(0, 10) : value === null || value === undefined ? '' : String(value));

const parse = (value: unknown): Record<string, unknown> => {
  if (value && typeof value === 'object') return value as Record<string, unknown>;
  try {
    return typeof value === 'string' && value ? JSON.parse(value) : {};
  } catch {
    return {};
  }
};

/** Form keys whose saved value would change with this update. */
export function changedFieldKeys(current: Record<string, unknown>, dto: Record<string, unknown>): string[] {
  const keys = new Set<string>();
  for (const [field, value] of Object.entries(dto)) {
    if (value === undefined) continue;
    if (field === 'details') {
      const before = parse(current.details);
      const after = parse(value);
      for (const detail of new Set([...Object.keys(before), ...Object.keys(after)])) {
        if (JSON.stringify(before[detail] ?? null) === JSON.stringify(after[detail] ?? null)) continue;
        // A list may be changed only by someone who may edit every field it stands for.
        for (const key of LIST_FIELDS[detail] ?? [KEY_FOR_DETAIL[detail] ?? detail]) keys.add(key);
      }
      continue;
    }
    if (text(current[field]) !== text(value)) keys.add(KEY_FOR_COLUMN[field] ?? field);
  }
  return [...keys];
}
