import type { PlannedShift } from './attendance-status';
import { readPunches } from './punch-reading';

const at = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const punches = (...times: string[]) => times.map((t) => ({ id: t, at: at(t), direction: 'UNKNOWN' }));
const shift: PlannedShift = { start_time: '09:00', end_time: '17:00', counted_minutes: 420, breaks: [{ paid: false, after_minutes: 240, length_minutes: 60 }] };
const read = (times: string[], now = '20:00', s: PlannedShift | null = shift) => {
  const r = readPunches(punches(...times), s, at(now));
  return { in: r.arrival?.id ?? null, out: r.departure?.id ?? null, missing: r.missing, half: r.half_day, worked: r.worked_minutes, long: r.long_break, away: r.away, onBreak: r.on_break };
};

describe('reading a day of punches', () => {
  it('takes two punches at start and end as the shift, with the break as planned', () => {
    expect(read(['09:00', '17:00'])).toMatchObject({ in: '09:00', out: '17:00', missing: [], worked: 420 });
  });

  it('uses the break actually punched, and points out a long one', () => {
    expect(read(['09:00', '13:00', '14:00', '17:00'])).toMatchObject({ worked: 420, long: 0, missing: [] });
    expect(read(['09:00', '13:00', '15:00', '17:00'])).toMatchObject({ worked: 360, long: 60 });
    expect(read(['09:00', '13:05', '13:35', '17:00'])).toMatchObject({ worked: 450 });
  });

  it('finds which of four punches is missing from the times', () => {
    expect(read(['13:00', '14:00', '17:00'])).toMatchObject({ in: null, out: '17:00', missing: ['CHECK_IN'] });
    expect(read(['09:00', '13:00', '14:00'])).toMatchObject({ in: '09:00', out: null, missing: ['CHECK_OUT'] });
    expect(read(['09:00', '13:00', '17:00'])).toMatchObject({ missing: ['BREAK_IN'], worked: 420 });
    expect(read(['09:00', '14:00', '17:00'])).toMatchObject({ missing: ['BREAK_OUT'], worked: 420 });
  });

  it('recognises either half of the day', () => {
    expect(read(['09:00', '13:00'])).toMatchObject({ half: 'FIRST', worked: 240, missing: [] });
    expect(read(['14:00', '17:00'])).toMatchObject({ half: 'SECOND', worked: 180, missing: [] });
    expect(read(['09:00', '15:00'])).toMatchObject({ half: null, out: '15:00' });
    expect(read(['12:00', '17:00'])).toMatchObject({ half: null, in: '12:00' });
  });

  it('does not call anything missing or half a day while the shift is running', () => {
    expect(read(['09:00', '13:00'], '13:20')).toMatchObject({ half: null, out: null, onBreak: true, missing: [] });
    expect(read(['09:00', '13:00', '14:00'], '15:00')).toMatchObject({ missing: [], onBreak: false });
    expect(read(['09:00'], '11:00')).toMatchObject({ in: '09:00', missing: [] });
  });

  it('handles one punch, only break punches, double taps and stepping out', () => {
    expect(read(['09:00'])).toMatchObject({ in: '09:00', missing: ['CHECK_OUT'], worked: null });
    expect(read(['17:05'])).toMatchObject({ in: null, out: '17:05', missing: ['CHECK_IN'] });
    expect(read(['13:00', '14:00'])).toMatchObject({ in: null, out: null, missing: ['CHECK_IN', 'CHECK_OUT'] });
    expect(read(['09:00', '09:01', '17:00', '17:02'])).toMatchObject({ in: '09:00', out: '17:00', missing: [], worked: 420 });
    expect(read(['09:00', '11:00', '11:30', '17:00'])).toMatchObject({ away: 30, worked: 390 });
    expect(read(['09:00', '11:00', '11:30', '13:00', '14:00', '17:00'])).toMatchObject({ away: 30, worked: 390 });
  });

  it('leaves a paid break counted, and honours a break that is not deducted automatically', () => {
    const with_ = (b: object) => ({ ...shift, breaks: [{ after_minutes: 240, length_minutes: 60, ...b }] });
    expect(read(['09:00', '13:00', '14:00', '17:00'], '20:00', with_({ paid: true })).worked).toBe(480);
    expect(read(['09:00', '17:00'], '20:00', with_({ auto_deduct: false })).worked).toBe(480);
  });

  it('treats the gap of a split shift as a break', () => {
    const split = { start_time: '08:00', end_time: '12:00', second_start_time: '16:00', second_end_time: '20:00', counted_minutes: 480 };
    expect(read(['08:00', '20:00'], '23:00', split).worked).toBe(480);
    expect(read(['08:00', '12:00', '16:00', '20:00'], '23:00', split)).toMatchObject({ worked: 480, missing: [] });
    expect(read(['08:00', '12:00'], '23:00', split).half).toBe('FIRST');
  });

  it('pairs punches on a day with no shift', () => {
    expect(read(['10:00', '12:00', '13:00', '15:00'], '20:00', null)).toMatchObject({ worked: 240, missing: [] });
    expect(read(['10:00', '12:00', '15:00'], '20:00', null).missing).toEqual(['PUNCH']);
  });
});
