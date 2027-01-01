import type { PlannedShift } from './attendance-status';
import { readPunches } from './punch-reading';

const at = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const punches = (...times: string[]) => times.map((t) => ({ id: t, at: at(t), direction: 'UNKNOWN' }));
const shift: PlannedShift = { start_time: '09:00', end_time: '17:00', counted_minutes: 420, breaks: [{ paid: false, after_minutes: 240, length_minutes: 60 }] };
const read = (times: string[], now = '20:00', s: PlannedShift | null = shift) => {
  const r = readPunches(punches(...times), s, at(now));
  return { in: r.arrival?.id ?? null, out: r.departure?.id ?? null, missing: r.missing, worked: r.worked_minutes, long: r.long_break, away: r.away, onBreak: r.on_break };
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

  it('takes two punches as arrival and departure, however much of the shift they cover', () => {
    expect(read(['09:00', '13:00'])).toMatchObject({ in: '09:00', out: '13:00', worked: 240, missing: [] });
    expect(read(['14:00', '17:00'])).toMatchObject({ in: '14:00', out: '17:00', worked: 180, missing: [] });
    expect(read(['09:00', '15:00'])).toMatchObject({ out: '15:00' });
    expect(read(['12:00', '17:00'])).toMatchObject({ in: '12:00' });
  });

  it('does not call anything missing while the shift is running', () => {
    expect(read(['09:00', '13:00'], '13:20')).toMatchObject({ out: null, onBreak: true, missing: [] });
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
    expect(read(['08:00', '12:00'], '23:00', split)).toMatchObject({ out: '12:00', worked: 240 });
  });

  it('takes what HR has named as fact', () => {
    const named = (...list: [string, string?][]) => {
      const r = readPunches(list.map(([t, role]) => ({ id: t, at: at(t), direction: 'UNKNOWN', role })), shift, at('20:00'));
      return { in: r.arrival?.id ?? null, out: r.departure?.id ?? null, missing: r.missing };
    };
    expect(named(['09:00'], ['13:00', 'BREAK_OUT'])).toEqual({ in: '09:00', out: null, missing: ['BREAK_IN', 'CHECK_OUT'] });
    expect(named(['13:00', 'CHECK_IN'], ['17:00'])).toEqual({ in: '13:00', out: '17:00', missing: [] });
    expect(named(['09:00', 'CHECK_OUT'])).toEqual({ in: null, out: '09:00', missing: ['CHECK_IN'] });
    expect(named(['09:00'], ['14:00', 'BREAK_IN'], ['17:00'])).toEqual({ in: '09:00', out: '17:00', missing: ['BREAK_OUT'] });
  });

  it('expects no break punches on a shift without breaks', () => {
    const plain = { ...shift, breaks: [] };
    expect(read(['09:00', '13:00', '17:00'], '20:00', plain)).toMatchObject({ in: '09:00', out: '17:00', missing: [], onBreak: false, worked: 480 });
    expect(read(['09:00', '11:00', '11:30', '17:00'], '20:00', plain)).toMatchObject({ away: 30, worked: 450 });
  });

  it('pairs punches on a day with no shift', () => {
    expect(read(['10:00', '12:00', '13:00', '15:00'], '20:00', null)).toMatchObject({ worked: 240, missing: [] });
    expect(read(['10:00', '12:00', '15:00'], '20:00', null).missing).toEqual(['PUNCH']);
  });
});
