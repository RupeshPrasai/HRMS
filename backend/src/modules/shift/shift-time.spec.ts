import { BreakLimits, checkShift, ShiftShape, toTime, windowsOf } from './shift-time';

const lunch: BreakLimits = {
  id: 'lunch', name: 'Lunch', paid: false, mandatory: true,
  after_from_minutes: 240, after_to_minutes: 300, min_minutes: 30, max_minutes: 60, required_after_minutes: 360,
};
const tea: BreakLimits = {
  id: 'tea', name: 'Tea', paid: true, mandatory: false,
  after_from_minutes: 120, after_to_minutes: 120, min_minutes: 10, max_minutes: 15,
};
const day: ShiftShape = { type: 'FIXED', start_time: '09:00', end_time: '17:00' };
const takeLunch = { rule_id: 'lunch', after_minutes: 240, length_minutes: 60 };

describe('shift times', () => {
  it('deducts unpaid breaks and counts paid ones', () => {
    const result = checkShift(day, [takeLunch, { rule_id: 'tea', after_minutes: 120, length_minutes: 15 }], [lunch, tea]);
    expect(result.errors).toEqual([]);
    expect(result).toMatchObject({ span_minutes: 480, unpaid_break_minutes: 60, paid_break_minutes: 15, counted_minutes: 420 });
  });

  it('ends a night shift on the next day', () => {
    const night: ShiftShape = { type: 'FIXED', start_time: '22:00', end_time: '06:00' };
    expect(windowsOf(night)).toEqual([{ start: 1320, end: 1800 }]);
    expect(toTime(1800)).toBe('06:00');
    const result = checkShift(night, [takeLunch], [lunch]);
    expect(result.errors).toEqual([]);
    expect(result.overnight).toBe(true);
  });

  it('adds up the two windows of a split shift and keeps breaks inside them', () => {
    const split: ShiftShape = { type: 'SPLIT', start_time: '08:00', end_time: '12:00', second_start_time: '13:00', second_end_time: '17:00' };
    expect(checkShift(split, [], []).counted_minutes).toBe(480);
    expect(checkShift(split, [takeLunch], [lunch]).errors).toContain('Lunch does not fit inside the shift.');
  });

  it('counts the minimum hours of a flexible shift', () => {
    const flexible: ShiftShape = { type: 'FLEXIBLE', start_time: '10:00', end_time: '15:00', min_work_minutes: 540 };
    expect(checkShift(flexible, [takeLunch], [lunch]).counted_minutes).toBe(540);
    expect(checkShift({ ...flexible, min_work_minutes: 60 }, [], []).errors).toHaveLength(1);
  });

  it('blocks a mandatory break outside its limits and only warns for an optional one', () => {
    expect(checkShift(day, [{ ...takeLunch, length_minutes: 90 }], [lunch]).errors).toHaveLength(1);
    const optional = checkShift(day, [{ rule_id: 'tea', after_minutes: 60, length_minutes: 15 }], [tea]);
    expect(optional.errors).toEqual([]);
    expect(optional.warnings).toHaveLength(1);
  });

  it('refuses overlapping breaks and very long shifts, and notes a missing required break', () => {
    expect(checkShift(day, [takeLunch, takeLunch], [lunch]).errors).toContain('Lunch overlaps Lunch.');
    expect(checkShift({ type: 'FIXED', start_time: '06:00', end_time: '23:00' }, [], []).errors).toHaveLength(1);
    expect(checkShift(day, [], [lunch]).warnings).toContain('Lunch is required after 6 h of work.');
  });
});
