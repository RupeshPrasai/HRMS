import { overtime, OvertimeDay } from './overtime';
import { Policy } from './policy';

const rules: Policy = {
  effective_from: new Date('2027-01-01'),
  daily_basis: 'DAILY_HOURS',
  daily_after_minutes: 480,
  weekly_after_minutes: 2880,
  week_starts_on: 0,
  min_overtime_minutes: 0,
  rounding_minutes: 1,
  holiday_work: 'OVERTIME',
  day_off_work: 'OVERTIME',
  stale_minutes: 15,
  offline_minutes: 1440,
  drift_minutes: 5,
};
// 2027-01-03 is a Sunday.
const day = (n: number, worked: number, patch: Partial<OvertimeDay> = {}): OvertimeDay => ({ date: `2027-01-${String(n).padStart(2, '0')}`, worked, expected: 480, holiday: false, day_off: false, ...patch });
const on = (days: OvertimeDay[], patch: Partial<Policy> = {}) => [...overtime(days, [{ ...rules, ...patch }]).values()];

describe('overtime', () => {
  it('counts the hours above the daily limit', () => {
    expect(on([day(3, 570)])[0].daily).toBe(90);
  });

  it('counts weekly hours not already counted by the day, once', () => {
    const week = on([3, 4, 5, 6, 7, 8].map((n) => day(n, 500)));
    expect(week.map((d) => d.daily)).toEqual([20, 20, 20, 20, 20, 20]);
    expect(week.every((d) => d.weekly === 0)).toBe(true);
    const fifty = on([3, 4, 5, 6, 7].map((n) => day(n, 480)).concat(day(8, 480), day(9, 120)));
    expect(fifty.map((d) => d.weekly)).toEqual([0, 0, 0, 0, 0, 0, 120]);
  });

  it('starts the week again on the chosen day', () => {
    const days = [day(8, 480), day(9, 480), day(10, 480)];
    expect(on(days, { weekly_after_minutes: 600 }).map((d) => d.weekly)).toEqual([0, 360, 0]);
    expect(on(days, { weekly_after_minutes: 600, week_starts_on: 6 }).map((d) => d.weekly)).toEqual([0, 0, 360]);
  });

  it('keeps holiday and day-off work in their own counts', () => {
    expect(on([day(3, 300, { holiday: true })])[0]).toEqual({ daily: 0, weekly: 0, holiday: 300, day_off: 0 });
    expect(on([day(3, 300, { day_off: true, expected: null })])[0].day_off).toBe(300);
    expect(on([day(3, 540, { holiday: true })], { holiday_work: 'NORMAL' })[0]).toMatchObject({ daily: 60, holiday: 0 });
  });

  it('can count time beyond the rostered shift instead', () => {
    expect(on([day(3, 330, { expected: 300 })], { daily_basis: 'BEYOND_SHIFT' })[0].daily).toBe(30);
    expect(on([day(3, 330, { expected: null })], { daily_basis: 'BEYOND_SHIFT' })[0].daily).toBe(0);
  });

  it('drops small amounts and rounds down', () => {
    expect(on([day(3, 494)], { min_overtime_minutes: 15 })[0].daily).toBe(0);
    expect(on([day(3, 524)], { rounding_minutes: 15 })[0].daily).toBe(30);
  });

  it('judges each day by the version in force, and counts nothing before the first', () => {
    const later = { ...rules, effective_from: new Date('2027-01-05'), daily_after_minutes: 420 };
    const result = overtime([day(1, 600), day(4, 500), day(5, 500)], [later, { ...rules, effective_from: new Date('2027-01-02') }]);
    expect([...result.values()].map((d) => d.daily)).toEqual([0, 20, 80]);
  });
});
