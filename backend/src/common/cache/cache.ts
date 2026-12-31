import { Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import Redis from 'ioredis';
import { requestContext } from '../request-context';

/**
 * Redis read cache for the attendance APIs.
 *
 * Every cached answer is stored under the current version number of each kind of data it was built
 * from. A database write bumps the number (see data-hooks.ts), so older answers are never read again
 * and simply expire. A read that overlaps a write lands under the old number, so it cannot linger.
 *
 * The cache is optional: with no REDIS_HOST, or Redis down, everything is read from the database.
 */
export type CacheTag =
  | 'holidays'
  | 'devices'
  | 'device-status'
  | 'connectors'
  | 'connector-status'
  | 'punches'
  | 'enrollments'
  | 'people'
  | 'org';

/** Upper bound on staleness if a change bypasses the app (SQL, seed scripts). */
export const CACHE_TTL_SECONDS = 60;
const PREFIX = 'hrms:';
const logger = new Logger('Cache');

let client: Redis | null | undefined;
/** Set when a version could not be bumped: cached answers may be old, so none are read for a while. */
let bypassUntil = 0;

function redis() {
  if (client !== undefined) return client;
  const host = process.env.REDIS_HOST;
  if (!host) return (client = null);
  client = new Redis({
    host,
    port: Number(process.env.REDIS_PORT || 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    // Fail straight away when Redis is unreachable; the database is the fallback.
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    commandTimeout: 500,
  });
  let reported = false;
  client.on('error', (error) => {
    if (!reported) logger.warn(`Redis unavailable, reading from the database: ${error.message}`);
    reported = true;
  });
  client.on('ready', () => (reported = false));
  return client;
}

/**
 * Returns the cached answer, or loads and caches it. The caller's access scope is part of the key,
 * so one user's answer is never given to a user who may see different rows.
 * The result comes back as JSON would carry it: dates are strings.
 */
export async function cached<T>(name: string, params: unknown, tags: CacheTag[], load: () => Promise<T>): Promise<T> {
  const r = redis();
  if (!r || Date.now() < bypassUntil) return load();
  let key: string;
  try {
    const versions = await r.mget(tags.map((t) => `${PREFIX}v:${t}`));
    const scope = requestContext.getStore()?.scope ?? null;
    key = `${PREFIX}c:${name}:${createHash('sha256').update(JSON.stringify([scope, params, versions])).digest('hex')}`;
    const hit = await r.get(key);
    if (hit !== null) return JSON.parse(hit) as T;
  } catch {
    return load();
  }
  const value = await load();
  r.set(key, JSON.stringify(value), 'EX', CACHE_TTL_SECONDS).catch(() => undefined);
  return value;
}

/** Call only after the change is committed. */
export async function invalidate(tags: Iterable<CacheTag>) {
  const r = redis();
  if (!r) return;
  try {
    await Promise.all([...new Set(tags)].map((t) => r.incr(`${PREFIX}v:${t}`)));
  } catch {
    bypassUntil = Date.now() + CACHE_TTL_SECONDS * 1000;
  }
}
