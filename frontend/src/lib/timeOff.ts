// Time off categories and policies. Stored in this browser's localStorage until the backend endpoint exists.

export type CategoryIcon = 'palm' | 'briefcase' | 'medical' | 'calendar';

/** Whether time accrues into a balance, is unlimited, or is adjusted by hand. */
export type PolicyType = 'accrual' | 'flexible' | 'manual' | 'event';

export const ELIGIBLE = { all: 'All employees', Female: 'Female employees', Male: 'Male employees' };

/** Leave given as a fixed number of days each time something happens, such as a birth or a death in the family. */
export interface EventRules {
  /** Numbers are as typed. */
  days: string;
  paidDays: string;
  eligible: keyof typeof ELIGIBLE;
}

export const eventText = (e: EventRules) => `${e.days} days each time, ${e.paidDays} of them paid. For ${ELIGIBLE[e.eligible].toLowerCase()}.`;

export const FREQUENCIES = {
  daily: 'Daily',
  weekly: 'Weekly',
  fortnightly: 'Every other week',
  twiceMonthly: 'Twice a month',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  twiceYearly: 'Twice a year',
  yearly: 'Yearly',
  anniversary: 'On anniversary',
  hourWorked: 'Per hour worked',
  daysWorked: 'Per days worked',
};

export const PERIODS = { days: 'Days', weeks: 'Weeks', months: 'Months', years: 'Years' };
export type Period = keyof typeof PERIODS;

const ordinal = (n: number) => `${n}${[1, 21].includes(n) ? 'st' : [2, 22].includes(n) ? 'nd' : [3, 23].includes(n) ? 'rd' : 'th'}`;

/** Days of the month an accrual can fall on. */
export const MONTH_DAYS: Record<string, string> = {
  ...Object.fromEntries(Array.from({ length: 28 }, (_, i) => [String(i + 1), ordinal(i + 1)])),
  last: 'Last day',
};

export const CARRYOVER_DATES = { january: '1st of January', shrawan: '1st of Shrawan (Nepali fiscal year)', hire: 'Employee hire date', other: 'Other...' };

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const FIRST_ACCRUAL = { prorated: 'Prorated, based on the accrual period', full: 'The full amount for the accrual period' };
export const RECEIVED = { start: 'At the start of the accrual period', end: 'At the end of the accrual period' };
export const TRANSITION = { eligible: 'Right when they become eligible', periodEnd: 'At the end of the accrual period' };

/** Cap and carryover, set for the starting schedule and again for each milestone. */
export interface BalanceRules {
  hasMaxBalance: boolean;
  maxBalance: string;
  hasCarryover: boolean;
  carryoverType: 'all' | 'upto';
  carryover: string;
}

export interface AccrualMilestone extends BalanceRules {
  after: string;
  afterUnit: Period;
  amount: string;
}

/** How an accruing policy earns time. Numbers are as typed. */
export interface Accrual extends BalanceRules {
  amount: string;
  unit: 'days' | 'hours';
  frequency: keyof typeof FREQUENCIES;
  weekDay: string;
  firstDay: string;
  secondDay: string;
  hasWaitingPeriod: boolean;
  waitingDays: string;
  waitingUnit: Period;
  milestones: AccrualMilestone[];
  carryoverDate: keyof typeof CARRYOVER_DATES;
  /** The date picked under Other. */
  carryoverMonth: string;
  carryoverDay: string;
  carryoverExpires: boolean;
  expiresAfter: string;
  expiresUnit: Period;
  resetNegative: boolean;
  firstAccrual: keyof typeof FIRST_ACCRUAL;
  received: keyof typeof RECEIVED;
  transition: keyof typeof TRANSITION;
  /** Days worked that earn the amount, when the frequency is Per days worked. */
  workedDays: string;
  /** A document is needed for leave longer than this many days in a row; '' for never. */
  documentAfter: string;
  /** Unused balance is paid out when the employee leaves. */
  encashOnExit: boolean;
}

export const newBalanceRules = (): BalanceRules => ({ hasMaxBalance: false, maxBalance: '', hasCarryover: false, carryoverType: 'upto', carryover: '' });

export const newAccrual = (unit: Accrual['unit']): Accrual => ({
  ...newBalanceRules(),
  amount: '',
  unit,
  frequency: 'twiceMonthly',
  weekDay: 'Monday',
  firstDay: '1',
  secondDay: '15',
  hasWaitingPeriod: false,
  waitingDays: '',
  waitingUnit: 'days',
  milestones: [],
  carryoverDate: 'january',
  carryoverMonth: MONTHS[0],
  carryoverDay: '1',
  carryoverExpires: false,
  expiresAfter: '',
  expiresUnit: 'days',
  resetNegative: false,
  firstAccrual: 'prorated',
  received: 'end',
  transition: 'eligible',
  workedDays: '20',
  documentAfter: '',
  encashOnExit: false,
});

/** Daily and Per hour worked depend on days or hours worked, so they have no fixed count. */
export const TIMES_PER_YEAR: Partial<Record<Accrual['frequency'], number>> = {
  weekly: 52,
  fortnightly: 26,
  twiceMonthly: 24,
  monthly: 12,
  quarterly: 4,
  twiceYearly: 2,
  yearly: 1,
  anniversary: 1,
};

/** "twice a month on the 1st and 15th" */
export const scheduleText = (a: Accrual) => {
  const frequency = (FREQUENCIES[a.frequency] ?? '').toLowerCase();
  if (a.frequency === 'weekly' || a.frequency === 'fortnightly') return a.weekDay ? `${frequency} on ${a.weekDay}` : frequency;
  if (a.frequency === 'daysWorked') return `for every ${a.workedDays} days worked`;
  const day = (value: string) => (value === 'last' ? 'last day' : MONTH_DAYS[value]);
  if (a.frequency === 'twiceMonthly') return `${frequency} on the ${day(a.firstDay)} and ${day(a.secondDay)}`;
  if (a.frequency === 'monthly' && a.firstDay) return `${frequency} on the ${day(a.firstDay)}`;
  return frequency;
};

/** The policy's history with one more entry. */
export const logged = (policy: { history?: { at: string; action: string }[] }, action: string) => [...(policy.history ?? []), { at: new Date().toISOString(), action }];

export interface TimeOffPolicy {
  accrual?: Accrual;
  event?: EventRules;
  /** Missing on policies made before the kind was asked for. */
  type?: PolicyType;
  id: string;
  name: string;
  /** Employee ids on this policy. */
  member_ids: string[];
  /** When the policy starts for each member: 'hire' or a yyyy-mm-dd date. */
  effective?: Record<string, string>;
  /** Changes made to this policy, oldest first. */
  history?: { at: string; action: string }[];
}

/** What the Add Time Off Category form sets. */
export interface CategorySettings {
  name: string;
  icon: CategoryIcon;
  /** Calendar colour, as #rrggbb. */
  color: string;
  paid: boolean;
  unit: 'hours' | 'days';
  /** Who sees the category name on the calendar. */
  visibility: 'everyone' | 'levels' | 'hidden';
  /** Access level ids, when visibility is 'levels'. */
  level_ids: string[];
}

/** Categories made before the form existed only have a name and icon. */
export interface TimeOffCategory extends Partial<Omit<CategorySettings, 'name' | 'icon'>> {
  id: string;
  name: string;
  icon: CategoryIcon;
  policies: TimeOffPolicy[];
}

const STORAGE_KEY = 'time-off.v1';

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const seed = (id: string, name: string, icon: CategoryIcon, policies: string[]): TimeOffCategory => ({
  id,
  name,
  icon,
  policies: policies.map((policy, i) => ({ id: `${id}-${i + 1}`, name: policy, member_ids: [] })),
});

/** Shown until the first change is saved. */
const DEFAULTS: TimeOffCategory[] = [
  seed('annual', 'Annual Leave/Holiday', 'palm', ['Vacation Full-Time', 'test']),
  seed('bereavement', 'Bereavement', 'briefcase', ['Bereavement Flexible Policy']),
  seed('in-lieu', 'In Lieu Time', 'briefcase', ['Comp/In Lieu Time Flexible Policy']),
  seed('parental', 'Parental Leave', 'calendar', ['Parental Leave']),
  seed('sick', 'Sick Leave', 'medical', ['Sick Leave', 'South Africa Sick Leave']),
  seed('unpaid', 'Unpaid Leave', 'calendar', ['Unpaid Leave']),
];

export function loadTimeOff(): TimeOffCategory[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as TimeOffCategory[]) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function saveTimeOff(categories: TimeOffCategory[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
}

export const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export interface EmployeeFilter {
  category: string;
  values: string[];
}

export interface HoursGroup {
  id: string;
  name: string;
  /** Hours as typed, Monday first. */
  hours: string[];
  /** Specific people. Unused by the first group, which covers everyone not in another group. */
  member_ids: string[];
  /** Department, location etc. An employee must match every category (any of its values); member_ids are added on top. */
  filters?: EmployeeFilter[];
}

const HOURS_KEY = 'time-off-hours.v1';

export const newHoursGroup = (id: string, name: string): HoursGroup => ({ id, name, hours: ['8', '8', '8', '8', '8', '0', '0'], member_ids: [] });

export function loadHours(): HoursGroup[] {
  const defaults = [newHoursGroup('everyone', 'Everyone')];
  if (typeof window === 'undefined') return defaults;
  try {
    const saved = window.localStorage.getItem(HOURS_KEY);
    if (!saved) return defaults;
    // Older saves hold one value per choice, as `filter` or in `filters`.
    type Old = { category: string; value?: string; values?: string[] };
    return (JSON.parse(saved) as (Omit<HoursGroup, 'filters'> & { filter?: Old; filters?: Old[] })[]).map(({ filter, filters, ...g }) => ({
      ...g,
      filters: (filters ?? (filter ? [filter] : [])).map((f) => ({ category: f.category, values: f.values ?? (f.value ? [f.value] : []) })),
    }));
  } catch {
    return defaults;
  }
}

export function saveHours(groups: HoursGroup[]) {
  window.localStorage.setItem(HOURS_KEY, JSON.stringify(groups));
}
