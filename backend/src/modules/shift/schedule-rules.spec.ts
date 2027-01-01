import { addDays, Rule, ruleFor, shiftOn, templateOn } from './schedule-rules';

const rule = (patch: Partial<Rule>): Rule => ({
  id: 'r', target_type: 'COMPANY', target_id: null, template_id: 'day', weekdays: [0, 1, 2, 3, 4, 5],
  rotation_days: null, anchor_day: 1, works_on_holidays: false, start_date: '2027-01-01', end_date: null, ...patch,
});
const person = { id: 'e1', department_id: 'd1', location_ids: ['l1'] };
const six = rule({ rotation_days: ['M', 'M', 'E', 'E', 'N', ''], start_date: '2027-01-29' });

describe('schedule rules', () => {
  it('rotates across a month end without restarting', () => {
    const days = Array.from({ length: 7 }, (_, i) => templateOn(six, addDays('2027-01-29', i)));
    expect(days).toEqual(['M', 'M', 'E', 'E', 'N', null, 'M']);
  });

  it('starts the cycle on the chosen day', () => {
    expect(templateOn({ ...six, anchor_day: 5 }, '2027-01-29')).toBe('N');
    expect(templateOn({ ...six, anchor_day: 5 }, '2027-01-31')).toBe('M');
  });

  it('gives a fixed shift on its weekdays only', () => {
    expect(templateOn(rule({}), '2027-01-01')).toBe('day'); // Friday
    expect(templateOn(rule({}), '2027-01-02')).toBeNull(); // Saturday
  });

  it('makes a holiday a day off unless the rule works holidays', () => {
    expect(shiftOn(rule({}), '2027-01-01', true)).toBeNull();
    expect(shiftOn(rule({}), '2027-01-01', false)).toBe('day');
    expect(shiftOn(rule({ works_on_holidays: true }), '2027-01-01', true)).toBe('day');
    expect(shiftOn(rule({ works_on_holidays: true }), '2027-01-02', true)).toBeNull(); // still not a working weekday
  });

  it('prefers the most specific rule, then the newest, and respects dates', () => {
    const rules = [
      rule({ id: 'company' }),
      rule({ id: 'location', target_type: 'LOCATION', target_id: 'l1' }),
      rule({ id: 'department', target_type: 'DEPARTMENT', target_id: 'd1', end_date: '2027-03-31' }),
      rule({ id: 'other', target_type: 'EMPLOYEE', target_id: 'e2' }),
      rule({ id: 'mine', target_type: 'EMPLOYEE', target_id: 'e1', start_date: '2027-06-01' }),
    ];
    expect(ruleFor(rules, person, '2027-02-01')?.id).toBe('department');
    expect(ruleFor(rules, person, '2027-04-01')?.id).toBe('location');
    expect(ruleFor(rules, person, '2027-07-01')?.id).toBe('mine');
    expect(ruleFor(rules, person, '2026-12-31')).toBeNull();
  });
});
