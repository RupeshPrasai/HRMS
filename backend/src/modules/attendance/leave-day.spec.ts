import { evaluate, PlannedShift } from './attendance-status';
import { leaveFor } from './leave-day';

const at = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const day: PlannedShift = { start_time: '09:00', end_time: '17:00', counted_minutes: 420, breaks: [{ paid: false, after_minutes: 180, length_minutes: 60 }] };
const run = (portion: 'FULL' | 'FIRST_HALF' | 'SECOND_HALF' | undefined, ...times: string[]) =>
  evaluate({
    shift: day,
    holiday: false,
    onLeave: false,
    punches: times.map((t) => ({ id: t, at: at(t), direction: 'UNKNOWN' })),
    now: at('20:00'),
    leave: leaveFor([day], portion)[0],
  });

describe('half and full day leave', () => {
  it('halves the day by working time, not by the clock', () => {
    expect(leaveFor([day], 'SECOND_HALF')).toEqual([{ start: at('09:00'), end: at('13:30') }]);
    expect(leaveFor([day], 'FIRST_HALF')).toEqual([{ start: at('13:30'), end: at('17:00') }]);
  });

  it('recalculates leaving early once the second half is leave', () => {
    expect(run(undefined, '09:00', '12:00').flags.left_early).toBe(300);
    expect(run('SECOND_HALF', '09:00', '12:00')).toMatchObject({ status: 'PRESENT', worked_minutes: 180, expected_minutes: 210, flags: { left_early: 90, late: 0 } });
    expect(run('SECOND_HALF', '09:00', '13:30')).toMatchObject({ worked_minutes: 210, flags: { left_early: 0, worked_on_leave: false } });
  });

  it('measures lateness from the half actually worked', () => {
    expect(run('FIRST_HALF', '13:30', '17:00').flags).toMatchObject({ late: 0, left_early: 0 });
    expect(run('FIRST_HALF', '14:00', '17:00').flags.late).toBe(30);
    expect(run('FIRST_HALF').status).toBe('ABSENT');
  });

  it('counts work done on leave and points it out, without early or late', () => {
    expect(run('SECOND_HALF', '09:00', '17:00')).toMatchObject({ worked_minutes: 420, flags: { worked_on_leave: true, stayed_late: 0 } });
    expect(run('FIRST_HALF', '09:00', '17:00').flags).toMatchObject({ worked_on_leave: true, early: 0 });
    expect(run('FULL', '09:00', '12:00')).toMatchObject({ status: 'LEAVE', worked_minutes: 180, expected_minutes: 0, flags: { worked_on_leave: true, left_early: 0, missing: [] } });
    expect(run('FULL')).toMatchObject({ status: 'LEAVE', flags: { worked_on_leave: false } });
  });

  it('halves a day of two shifts by their total', () => {
    const am: PlannedShift = { start_time: '06:00', end_time: '10:00', counted_minutes: 240 };
    const pm: PlannedShift = { start_time: '17:00', end_time: '21:00', counted_minutes: 240 };
    expect(leaveFor([am, pm], 'FIRST_HALF')).toEqual(['FULL', undefined]);
    expect(leaveFor([am, pm], 'SECOND_HALF')).toEqual([undefined, 'FULL']);
  });
});
