export interface HolidayTarget {
  type: 'location' | 'department' | 'employee';
  target_id: string;
  name?: string;
}

export interface Holiday {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  first_date: string;
  repeats_yearly: boolean;
  source: string;
  country_code: string | null;
  targets: HolidayTarget[];
}

export interface HolidayInput {
  name: string;
  start_date: string;
  end_date: string;
  repeats_yearly?: boolean;
  targets?: HolidayTarget[];
  source?: 'custom' | 'standard' | 'import';
  country_code?: string;
}

const day = (iso: string) => new Date(`${iso}T00:00:00`);
const format = (iso: string, options: Intl.DateTimeFormatOptions) => day(iso).toLocaleDateString('en-US', options);

/** "Jan 14, 2027", "Apr 14–15, 2027" or "Apr 30 – May 1, 2027". */
export function formatRange(start: string, end: string) {
  const full: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  if (start === end) return format(start, full);
  if (start.slice(0, 7) === end.slice(0, 7)) return `${format(start, { month: 'short', day: 'numeric' })}–${Number(end.slice(8))}, ${end.slice(0, 4)}`;
  return `${format(start, { month: 'short', day: 'numeric' })} – ${format(end, full)}`;
}

export function appliesToText(targets: HolidayTarget[]) {
  if (!targets.length) return 'Everyone';
  const names = targets.map((t) => t.name ?? 'Removed');
  return names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ');
}
