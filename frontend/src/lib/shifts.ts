export interface BreakRule {
  id?: string;
  name: string;
  paid: boolean;
  mandatory: boolean;
  after_from_minutes: number;
  after_to_minutes: number;
  min_minutes: number;
  max_minutes: number;
  required_after_minutes: number | null;
  auto_deduct: boolean;
}

export interface BreakPolicy {
  id: string;
  name: string;
  version: number;
  is_active: boolean;
  rules: BreakRule[];
  _count: { templates: number };
}

export interface ShiftSummary {
  errors: string[];
  warnings: string[];
  overnight: boolean;
  span_minutes: number;
  paid_break_minutes: number;
  unpaid_break_minutes: number;
  counted_minutes: number;
}

export const hoursText = (minutes: number) => `${Math.round((minutes / 60) * 100) / 100} h`;

/** A text box holding a number: empty means "not set". */
export const toNumber = (value: string) => (value.trim() === '' ? null : Number(value));

export interface ShiftOption {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface Rotation {
  id: string;
  name: string;
  days: string[];
  is_active: boolean;
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Today's date as YYYY-MM-DD in the company's timezone. */
export const todayText = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date());

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
