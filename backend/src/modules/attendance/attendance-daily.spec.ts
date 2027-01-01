import { utcToLocal } from './local-day';

describe('local time', () => {
  it('shows Nepal time', () => {
    expect(utcToLocal(new Date('2026-12-30T10:05:43Z'), 'Asia/Kathmandu')).toEqual({ date: '2026-12-30', time: '15:50:43' });
  });
});
