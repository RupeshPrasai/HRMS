/** Whether a device is still sending, and whether its clock can be believed. Pure. */

export type Health = 'ONLINE' | 'STALE' | 'OFFLINE' | 'NEVER' | 'INACTIVE';

interface Heartbeat {
  is_active: boolean;
  last_connected_at: Date | null;
}

export function healthOf(device: Heartbeat, limits: { stale_minutes: number; offline_minutes: number }, now = Date.now()): Health {
  if (!device.is_active) return 'INACTIVE';
  if (!device.last_connected_at) return 'NEVER';
  const silent = (now - device.last_connected_at.getTime()) / 60_000;
  if (silent >= limits.offline_minutes) return 'OFFLINE';
  return silent >= limits.stale_minutes ? 'STALE' : 'ONLINE';
}

/** A pushing device asks for work every 30 seconds, so a longer gap means contact was lost. */
const GAP_MS = 3 * 60_000;
/** After contact returns the device sends what it stored, which is old without its clock being wrong. */
const SETTLE_MS = 5 * 60_000;

/** The start of the unbroken contact this request belongs to. */
export function onlineSince(device: { online_since: Date | null; last_connected_at: Date | null }, now = new Date()) {
  const broken = !device.online_since || !device.last_connected_at || now.getTime() - device.last_connected_at.getTime() > GAP_MS;
  return broken ? now : device.online_since!;
}

/** Whether punches arriving now were made just now, so their age shows how wrong the clock is. */
export function isLive(device: { online_since: Date | null; last_connected_at: Date | null }, now = new Date()) {
  return now.getTime() - onlineSince(device, now).getTime() >= SETTLE_MS;
}

/**
 * Device time minus server time in seconds, or null where it cannot be told. A punch from the
 * future is always wrong; an old one only counts against the clock when it was sent live.
 */
export function clockOffset(punchedAt: Date, receivedAt: Date, live: boolean) {
  const seconds = Math.round((punchedAt.getTime() - receivedAt.getTime()) / 1000);
  return live || seconds > 60 ? seconds : null;
}
