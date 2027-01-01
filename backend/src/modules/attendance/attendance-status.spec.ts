import { assignPunches, evaluate, PlannedShift, punchWindow, punchWindows } from './attendance-status';

const at = (h: number, m = 0) => h * 60 + m;
const day: PlannedShift = { start_time: '09:00', end_time: '17:00', counted_minutes: 420, breaks: [{ paid: false, after_minutes: 240, length_minutes: 60 }], late_after_minutes: 10 };
const night: PlannedShift = { start_time: '22:00', end_time: '06:00', counted_minutes: 480 };
const punches = (...times: number[]) => times.map((t) => ({ id: String(t), at: t, direction: 'UNKNOWN' }));
const base = { shift: day, holiday: false, onLeave: false, punches: punches(), now: at(20) };

describe('attendance against the shift', () => {
  it('is on time within the allowance and takes the unpaid break off', () => {
    const r = evaluate({ ...base, punches: punches(at(9, 10), at(17)) });
    expect(r).toMatchObject({ status: 'PRESENT', worked_minutes: 410, expected_minutes: 420 });
    expect(r.flags).toMatchObject({ late: 0, left_early: 0 });
  });

  it('measures lateness and early departure from the shift times', () => {
    expect(evaluate({ ...base, punches: punches(at(9, 25), at(16)) }).flags).toMatchObject({ late: 25, left_early: 60 });
  });

  it('waits before calling someone absent', () => {
    expect(evaluate({ ...base, now: at(8) }).status).toBe('UPCOMING');
    expect(evaluate({ ...base, now: at(11) }).status).toBe('NOT_IN');
    expect(evaluate({ ...base, now: at(17) }).status).toBe('ABSENT');
    expect(evaluate({ ...base, onLeave: true }).status).toBe('LEAVE');
  });

  it('does not judge a departure while the shift is running', () => {
    expect(evaluate({ ...base, punches: punches(at(9), at(11)), now: at(12) }).flags.left_early).toBe(0);
    expect(evaluate({ ...base, punches: punches(at(9)), now: at(19) }).flags.missing).toEqual(['CHECK_OUT']);
  });

  it('calls leaving at lunch early, and arriving after it late', () => {
    expect(evaluate({ ...base, punches: punches(at(9), at(13)) }).flags.left_early).toBe(240);
    expect(evaluate({ ...base, punches: punches(at(14), at(17)) })).toMatchObject({ expected_minutes: 420, flags: { late: 300 } });
  });

  it('tells days off, holidays and unrostered people apart', () => {
    expect(evaluate({ ...base, shift: null }).status).toBe('OFF');
    expect(evaluate({ ...base, shift: null, holiday: true }).status).toBe('HOLIDAY');
    expect(evaluate({ ...base, shift: undefined }).status).toBe('UNSCHEDULED');
    expect(evaluate({ ...base, shift: null, punches: punches(at(10)) }).status).toBe('PRESENT');
  });

  it('divides punches halfway between two shifts of a day', () => {
    const am: PlannedShift = { start_time: '06:00', end_time: '11:00', counted_minutes: 300 };
    const pm: PlannedShift = { start_time: '17:00', end_time: '22:00', counted_minutes: 300 };
    expect(punchWindows([], [am, pm], [])).toEqual([{ from: 0, to: at(14) }, { from: at(14), to: at(24) }]);
    expect(punchWindows([am], [], [])).toEqual([{ from: 0, to: at(24) }]);
  });

  it('keeps a night shift together and does not count its morning twice', () => {
    expect(punchWindow(null, night, null)).toEqual({ from: at(18), to: at(36) });
    expect(punchWindow(night, night, night).from).toBe(at(18));
    expect(punchWindow(night, null, null)).toEqual({ from: at(12), to: at(24) });
    expect(punchWindow(night, day, null).from).toBe(at(7, 30));
    expect(evaluate({ ...base, shift: night, punches: punches(at(22), at(30)), now: at(40) }).worked_minutes).toBe(480);
  });
});

describe('the changeover between two shifts', () => {
  const morning: PlannedShift = { start_time: '05:00', end_time: '08:00', counted_minutes: 180 };
  const day: PlannedShift = { start_time: '09:00', end_time: '17:00', counted_minutes: 480 };
  const t = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const shiftsOf = (...times: string[]) =>
    assignPunches([], [morning, day], [], times.map((x) => ({ id: x, at: t(x), direction: 'UNKNOWN' })));

  it('gives an open shift first claim', () => {
    expect(shiftsOf('05:00', '08:30')).toEqual([0, 0]);
    expect(shiftsOf('05:00', '08:50')).toEqual([0, 1]);
  });

  it('reads two punches as check-out then check-in', () => {
    expect(shiftsOf('05:00', '08:10', '08:50')).toEqual([0, 0, 1]);
    expect(shiftsOf('05:00', '08:25', '08:35')).toEqual([0, 0, 1]);
    expect(shiftsOf('05:00', '08:10', '08:11')).toEqual([0, 0, 0]);
  });

  it('goes by the halfway point when the earlier shift is not open', () => {
    expect(shiftsOf('08:30')).toEqual([1]);
    expect(shiftsOf('05:00', '08:00', '08:40')).toEqual([0, 0, 1]);
  });
});
