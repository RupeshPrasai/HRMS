import { clockOffset, healthOf, isLive, onlineSince } from './device-health';

const now = new Date('2027-01-03T10:00:00Z');
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
const limits = { stale_minutes: 15, offline_minutes: 1440 };

describe('device health', () => {
  it('goes from online to stale to offline as the silence grows', () => {
    const at = (minutes: number) => healthOf({ is_active: true, last_connected_at: ago(minutes) }, limits, now.getTime());
    expect([at(1), at(20), at(2000)]).toEqual(['ONLINE', 'STALE', 'OFFLINE']);
    expect(healthOf({ is_active: true, last_connected_at: null }, limits)).toBe('NEVER');
  });

  it('trusts a punch age only after contact has been steady', () => {
    expect(isLive({ online_since: ago(60), last_connected_at: ago(1) }, now)).toBe(true);
    // Back after an outage: what it stored is old.
    expect(isLive({ online_since: ago(600), last_connected_at: ago(30) }, now)).toBe(false);
    expect(isLive({ online_since: ago(2), last_connected_at: ago(1) }, now)).toBe(false);
    expect(onlineSince({ online_since: ago(600), last_connected_at: ago(30) }, now)).toBe(now);
  });

  it('measures a slow clock only when live, and a fast one always', () => {
    expect(clockOffset(ago(45), now, true)).toBe(-2700);
    expect(clockOffset(ago(45), now, false)).toBeNull();
    expect(clockOffset(ago(-10), now, false)).toBe(600);
  });
});
