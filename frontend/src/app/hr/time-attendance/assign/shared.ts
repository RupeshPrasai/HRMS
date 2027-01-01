import { todayText } from '@/lib/shifts';

export type TargetType = 'COMPANY' | 'LOCATION' | 'DEPARTMENT' | 'EMPLOYEE';

export const TARGET_LABEL: Record<TargetType, string> = { COMPANY: 'Everyone', LOCATION: 'Location', DEPARTMENT: 'Department', EMPLOYEE: 'Employee' };

export const LIST = '/hr/time-attendance/assign';

export interface Assignment {
  id: string;
  target_type: TargetType;
  target_id: string | null;
  target_name: string;
  template_name: string | null;
  rotation_name: string | null;
  template_id: string | null;
  rotation_id: string | null;
  overridden_count: number;
  slot: number;
  weekdays: number[];
  anchor_day: number;
  works_on_holidays: boolean;
  start_date: string;
  end_date: string | null;
}

export type Status = 'current' | 'upcoming' | 'ended';
export const STATUS_LABEL: Record<Status, string> = { current: 'Current', upcoming: 'Upcoming', ended: 'Ended' };
export const STATUS_CLASS: Record<Status, string> = {
  current: 'bg-teal-50 text-teal-800',
  upcoming: 'bg-indigo-100 text-indigo-800',
  ended: 'bg-gray-200 text-gray-700',
};

export const statusOf = (a: Assignment): Status => {
  const today = todayText();
  if (a.start_date > today) return 'upcoming';
  return a.end_date && a.end_date < today ? 'ended' : 'current';
};
