// Starting set of leave under Nepal's Labour Act, 2074 (2017). Every value can be edited afterwards.
// Figures were taken from published summaries of the Act, not its official text.

import { Accrual, CategoryIcon, EventRules, TimeOffCategory, TimeOffPolicy, logged, newAccrual } from '@/lib/timeOff';

const accrual = (changes: Partial<Accrual>): Accrual => ({ ...newAccrual('days'), carryoverDate: 'shrawan', ...changes });

const category = (id: string, name: string, icon: CategoryIcon, color: string, policy: Pick<TimeOffPolicy, 'type' | 'accrual' | 'event'>): TimeOffCategory => ({
  id,
  name,
  icon,
  color,
  paid: true,
  unit: 'days',
  visibility: 'hidden',
  level_ids: [],
  policies: [{ id: `${id}-1`, name, ...policy, member_ids: [], history: logged({}, 'Added from Nepal Labour Act leave') }],
});

const perEvent = (days: string, paidDays: string, eligible: EventRules['eligible']) => ({ type: 'event' as const, event: { days, paidDays, eligible } });

/** Public holidays are not here: they belong in a holiday calendar, not a leave balance. */
const nepalLeave = (): TimeOffCategory[] => [
  category('np-home', 'Home Leave', 'palm', '#166534', {
    type: 'accrual',
    // 1 day for every 20 days worked, kept up to 90.
    accrual: accrual({ amount: '1', frequency: 'daysWorked', workedDays: '20', hasMaxBalance: true, maxBalance: '90', hasCarryover: true, carryoverType: 'all', encashOnExit: true }),
  }),
  category('np-sick', 'Sick Leave (Nepal)', 'medical', '#dc2626', {
    type: 'accrual',
    // 12 days a year, pro-rated in the first year, kept up to 45. Certificate beyond 3 days.
    accrual: accrual({ amount: '12', frequency: 'yearly', received: 'start', hasMaxBalance: true, maxBalance: '45', hasCarryover: true, carryoverType: 'all', documentAfter: '3', encashOnExit: true }),
  }),
  category('np-maternity', 'Maternity Leave', 'calendar', '#be185d', perEvent('98', '60', 'Female')),
  category('np-maternity-care', 'Maternity Care Leave', 'calendar', '#2563eb', perEvent('15', '15', 'Male')),
  category('np-mourning', 'Mourning Leave', 'briefcase', '#475569', perEvent('13', '13', 'all')),
  // Given by hand when someone works on a holiday.
  category('np-substitute', 'Substitute Leave', 'calendar', '#0f766e', { type: 'manual' }),
];

export const hasNepalLeave = (categories: TimeOffCategory[]) => nepalLeave().every((n) => categories.some((c) => c.id === n.id));

/** Adds whichever of them are missing, leaving existing categories as they are. */
export const addNepalLeave = (categories: TimeOffCategory[]) => [...categories, ...nepalLeave().filter((n) => !categories.some((c) => c.id === n.id))];
