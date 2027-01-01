import { MonthRow, summariseMonth } from './month-summary';

const row = (patch: Partial<MonthRow> = {}, flags: Partial<MonthRow['flags']> = {}): MonthRow => ({
  employee: { id: 'e1', code: 'E-1', name: 'Asha Rai', department: null },
  status: 'PRESENT', shift: { name: 'Day' }, day_off: false, holiday: null, leave: null, first_in: '09:00:00', last_out: '17:00:00',
  worked_minutes: 420, expected_minutes: 420, punches: [1, 2],
  flags: { late: 0, left_early: 0, early: 0, stayed_late: 0, long_break: 0, away: 0, on_break: false, missing: [], worked_on_leave: false, awaiting_data: false, clock: 0, ...flags },
  ...patch,
});
const month = (...days: MonthRow[][]) => summariseMonth(days.map((rows, i) => ({ date: `2027-01-0${i + 1}`, rows })))[0];

describe('monthly attendance', () => {
  it('counts present, absent and hours', () => {
    const r = month([row({}, { late: 20 })], [row({ status: 'ABSENT', worked_minutes: null, punches: [] })]);
    expect(r).toMatchObject({ scheduled: 2, present: 1, absent: 1, late_count: 1, late_minutes: 20, worked_minutes: 420, expected_minutes: 840 });
  });

  it('counts a half day of leave as half', () => {
    const r = month([row({ leave: { portion: 'SECOND_HALF' }, expected_minutes: 210, worked_minutes: 210 })], [row({ status: 'LEAVE', leave: { portion: 'FULL' }, expected_minutes: 0 })]);
    expect(r).toMatchObject({ scheduled: 2, present: 0.5, leave: 1.5, absent: 0, expected_minutes: 210 });
  });

  it('counts a day with a missing punch as present, without hours, to be checked', () => {
    const r = month([row({ worked_minutes: null, last_out: null }, { missing: ['CHECK_OUT'] })]);
    expect(r).toMatchObject({ present: 1, worked_minutes: 0, to_check: 1 });
  });

  it('shares a day between its shifts', () => {
    const r = month([row(), row({ status: 'ABSENT', punches: [] })]);
    expect(r).toMatchObject({ scheduled: 1, present: 0.5, absent: 0.5 });
  });

  it('tells holidays, days off and unrostered work apart, and leaves a running shift alone', () => {
    const off = { shift: null, day_off: true, status: 'OFF', punches: [], worked_minutes: null, expected_minutes: null };
    const r = month([row({ ...off, holiday: 'New Year' })], [row(off)], [row({ ...off, status: 'PRESENT', punches: [1] })], [row({ status: 'NOT_IN', punches: [] })], [row({ worked_minutes: null, last_out: null })]);
    expect(r).toMatchObject({ holidays: 1, days_off: 2, unrostered_worked: 1, scheduled: 2, present: 1, absent: 0, expected_minutes: 0 });
  });
});
