// Shared holiday types and the rules for who a holiday applies to.

export interface Audience {
  all: boolean;
  departments: string[];
  divisions: string[];
  locations: string[];
  employment_types: string[];
  job_titles: string[];
  people: string[];
  /** Left out even when a selection above includes them. */
  excluded?: string[];
}

export type AudienceKey = Exclude<keyof Audience, 'all' | 'excluded'>;

export interface PayRow {
  hours: number;
  group: string;
}

export interface HolidayPay {
  mode: 'HOURS' | 'RATE';
  rows?: PayRow[];
  rate?: number;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  end_date?: string | null;
  country?: string | null;
  hidden?: boolean;
  audience?: Audience | null;
  pay?: HolidayPay | null;
}

export interface StaffMember {
  id: string;
  first_name: string;
  last_name: string;
  job_title?: string | null;
  employment_type?: string | null;
  employment_status?: string | null;
  work_location?: string | null;
  department_id?: string | null;
  department?: { division_id?: string | null } | null;
  company?: { organization_id?: string } | null;
}

export const EMPLOYMENT_TYPES: Record<string, string> = {
  FULL_TIME: 'Full-Time',
  PART_TIME: 'Part-Time',
  CONTRACT: 'Contractor',
  TEMPORARY: 'Temporary',
};

/** Who holiday hours can be set for, in the order the list shows them. */
export const PAY_GROUPS: Record<string, string> = {
  CONTRACT: 'Contractor',
  FULL_TIME: 'Full-Time',
  FURLOUGHED: 'Furloughed',
  PART_TIME: 'Part-Time',
  TERMINATED: 'Terminated',
  ALL: 'All Employees',
  EVERYONE_ELSE: 'Everyone Else',
};

export const emptyAudience = (): Audience => ({
  all: false,
  departments: [],
  divisions: [],
  locations: [],
  employment_types: [],
  job_titles: [],
  people: [],
  excluded: [],
});

const LEFT = ['RESIGNED', 'TERMINATED'];

/** Current employees included by any of the selections. */
export function assignedStaff(audience: Audience | null | undefined, staff: StaffMember[]): StaffMember[] {
  if (!audience) return [];
  return staff.filter((e) => {
    if (LEFT.includes(e.employment_status ?? '')) return false;
    if (audience.excluded?.includes(e.id)) return false;
    return (
      audience.all ||
      audience.departments.includes(e.department_id ?? '') ||
      audience.divisions.includes(e.department?.division_id ?? '') ||
      audience.locations.includes(e.work_location ?? '') ||
      audience.employment_types.includes(e.employment_type ?? '') ||
      audience.job_titles.includes(e.job_title ?? '') ||
      audience.people.includes(e.id)
    );
  });
}

export const employeeCount = (n: number) => `${n} Employee${n === 1 ? '' : 's'}`;

export const payLabel = (pay: HolidayPay | null | undefined) => {
  if (!pay) return '';
  if (pay.mode === 'RATE') return `${pay.rate}x base rate`;
  return (pay.rows ?? []).map((r) => `${r.hours} hrs (${PAY_GROUPS[r.group] ?? r.group})`).join(', ');
};
