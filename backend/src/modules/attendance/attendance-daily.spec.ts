import { summarise } from './attendance-daily.service';
import { utcToLocal } from './local-day';

const p = (time: string, direction = 'UNKNOWN') => ({ id: time, time, direction, device: null, source: 'DEVICE' });

describe('day summary', () => {
  it('uses first and last punch when no key was pressed', () => {
    expect(summarise([p('09:00:00'), p('13:00:00'), p('17:30:00')])).toEqual({ first_in: '09:00:00', last_out: '17:30:00', minutes: 510 });
  });
  it('never takes a check-out as arrival or a check-in as departure', () => {
    expect(summarise([p('08:00:00', 'OUT'), p('09:00:00'), p('17:00:00', 'IN')])).toMatchObject({ first_in: '09:00:00', last_out: null });
  });
  it('has no departure after a single punch', () => {
    expect(summarise([p('09:00:00')])).toEqual({ first_in: '09:00:00', last_out: null, minutes: null });
  });
  it('shows Nepal time', () => {
    expect(utcToLocal(new Date('2026-12-30T10:05:43Z'), 'Asia/Kathmandu')).toEqual({ date: '2026-12-30', time: '15:50:43' });
  });
});
