import { clashes, planRoster } from './roster';
import type { Rule } from './schedule-rules';
import type { ShiftShape } from './shift-time';

const shape = (start_time: string, end_time: string) => ({ type: 'FIXED', start_time, end_time }) as ShiftShape;
const shapes: Record<string, ShiftShape> = { am: shape('06:00', '11:00'), pm: shape('17:00', '22:00'), late: shape('11:30', '16:00'), noon: shape('12:00', '15:00'), night: shape('22:00', '06:00') };
const rule = (id: string, template_id: string, slot = 1, patch: Partial<Rule> = {}): Rule => ({
  id, slot, template_id, target_type: 'EMPLOYEE', target_id: 'e1', weekdays: [0, 1, 2, 3, 4, 5, 6],
  rotation_days: null, anchor_day: 1, works_on_holidays: false, start_date: '2027-01-01', end_date: null, ...patch,
});
const plan = (rules: Rule[], extra: Partial<Parameters<typeof planRoster>[0]> = {}) =>
  planRoster({ rules, people: [{ id: 'e1', department_id: null, location_ids: [] }], days: ['2027-01-03', '2027-01-04'], holiday: () => false, times: (id) => shapes[id], ...extra });
const list = (rows: { date: string; slot: number; template_id: string | null }[]) => rows.map((r) => `${r.date.slice(8)}:${r.slot}:${r.template_id}`);

describe('roster with several shifts', () => {
  it('adds a second shift alongside the first, only on its own weekdays', () => {
    const { rows } = plan([rule('a', 'am'), rule('b', 'pm', 2, { weekdays: [1] })]);
    expect(list(rows)).toEqual(['03:1:am', '04:1:am', '04:2:pm']);
  });

  it('takes any number of extra shifts', () => {
    const { rows } = plan([rule('a', 'am'), rule('b', 'noon', 2), rule('c', 'pm', 7)]);
    expect(list(rows).filter((r) => r.startsWith('03'))).toEqual(['03:1:am', '03:2:noon', '03:7:pm']);
  });

  it('is a day off only when no shift applies', () => {
    const weekdays = { weekdays: [1] };
    expect(list(plan([rule('a', 'am', 1, weekdays), rule('b', 'pm', 2, { weekdays: [0] })]).rows).sort()).toEqual(['03:2:pm', '04:1:am']);
    expect(list(plan([rule('a', 'am', 1, weekdays), rule('b', 'pm', 2, weekdays)]).rows)).toContain('03:1:null');
  });

  it('leaves out an additional shift closer than an hour', () => {
    const { rows, dropped } = plan([rule('a', 'am'), rule('b', 'late', 2)]);
    expect(list(rows)).toEqual(['03:1:am', '04:1:am']);
    expect(dropped).toHaveLength(2);
  });

  it('checks a night shift against the next morning', () => {
    expect(clashes(shapes.night, shapes.am, 1)).toBe(false);
    expect(clashes(shapes.night, shape('05:00', '09:00'), 1)).toBe(true);
  });

  it('does not touch a day set by hand', () => {
    const { rows } = plan([rule('a', 'am'), rule('b', 'pm', 2)], { kept: [{ person: 'e1', date: '2027-01-03', slot: 1, changed: true, times: null }] });
    expect(list(rows)).toEqual(['04:1:am', '04:2:pm']);
  });
});
