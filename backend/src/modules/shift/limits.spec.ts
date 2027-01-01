import { breaches, Limits, newlyBlocked, Worked } from './limits';

const limits: Limits = {
  effective_from: new Date('2027-01-01'),
  week_starts_on: 0,
  max_shift_minutes: 720,
  min_rest_minutes: 660,
  max_week_minutes: 2880,
  max_consecutive_days: 6,
  limit_action: 'WARN',
};
// 2027-01-03 is a Sunday.
const shift = (n: number, start_time = '09:00', end_time = '17:00', minutes = 480): Worked => ({
  date: `2027-01-${String(n).padStart(2, '0')}`,
  shape: { type: 'FIXED', start_time, end_time } as Worked['shape'],
  minutes,
});
const kinds = (shifts: Worked[], patch: Partial<Limits> = {}) => breaches(shifts, [{ ...limits, ...patch }]).map((b) => `${b.date.slice(8)} ${b.kind}`);

describe('shift limits', () => {
  it('allows an ordinary week', () => {
    expect(kinds([3, 4, 5, 6, 7, 8].map((n) => shift(n)))).toEqual([]);
  });

  it('flags a long shift', () => {
    expect(kinds([shift(3, '06:00', '20:00')])).toEqual(['03 SHIFT_LENGTH']);
  });

  it('measures rest between days, not between shifts of one day', () => {
    expect(kinds([shift(3, '14:00', '22:00'), shift(4, '06:00', '14:00')])).toEqual(['04 REST']);
    expect(kinds([shift(3, '06:00', '10:00', 240), shift(3, '17:00', '21:00', 240)])).toEqual([]);
  });

  it('flags the day a week or a run goes over', () => {
    expect(kinds([3, 4, 5, 6, 7, 8, 9].map((n) => shift(n)))).toEqual(['09 DAYS', '09 WEEK']);
  });

  it('refuses only a new breach, and only when set to', () => {
    const before = [shift(3, '06:00', '20:00')];
    const after = [...before, shift(4, '06:00', '20:00')];
    expect(newlyBlocked(before, after, [limits])).toBeUndefined();
    const blocking = [{ ...limits, limit_action: 'BLOCK' }];
    expect(newlyBlocked(before, after, blocking)?.date).toBe('2027-01-04');
    expect(newlyBlocked(before, before, blocking)).toBeUndefined();
  });
});
