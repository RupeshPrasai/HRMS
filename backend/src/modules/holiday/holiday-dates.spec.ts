import { appliesTo, isDay, occurrence } from './holiday-dates';

const holiday = (start: string, end = start, repeats = false) => ({
  start_date: new Date(start),
  end_date: new Date(end),
  repeats_yearly: repeats,
});

describe('holiday dates', () => {
  it('rejects dates that do not exist', () => {
    expect(isDay('2027-02-28')).toBe(true);
    expect(isDay('2027-02-30')).toBe(false);
  });

  it('keeps a one-off holiday in its own years', () => {
    expect(occurrence(holiday('2027-03-08'), 2027)).toEqual({ start: '2027-03-08', end: '2027-03-08' });
    expect(occurrence(holiday('2027-03-08'), 2028)).toBeNull();
    expect(occurrence(holiday('2027-12-31', '2028-01-01'), 2028)).toEqual({ start: '2027-12-31', end: '2028-01-01' });
  });

  it('repeats from the first year on, skipping 29 February when it does not exist', () => {
    expect(occurrence(holiday('2027-01-26', '2027-01-26', true), 2030)?.start).toBe('2030-01-26');
    expect(occurrence(holiday('2027-01-26', '2027-01-26', true), 2026)).toBeNull();
    expect(occurrence(holiday('2028-02-29', '2028-02-29', true), 2029)).toBeNull();
  });

  it('matches people by employee, department or work location', () => {
    const person = { id: 'e1', department_id: 'd1', work_location: 'Head Office' };
    const names = new Map([['l1', 'head office']]);
    expect(appliesTo([], person, names)).toBe(true);
    expect(appliesTo([{ type: 'employee', target_id: 'e1' }], person, names)).toBe(true);
    expect(appliesTo([{ type: 'department', target_id: 'd2' }], person, names)).toBe(false);
    expect(appliesTo([{ type: 'location', target_id: 'l1' }], person, names)).toBe(true);
    expect(appliesTo([{ type: 'location', target_id: 'l2' }], person, names)).toBe(false);
  });
});
