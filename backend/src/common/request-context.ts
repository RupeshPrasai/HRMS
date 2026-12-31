import { AsyncLocalStorage } from 'async_hooks';
import type { AuthUser } from './auth/auth-user';
import type { AccessScope } from './auth/access-scope';
import type { CacheTag } from './cache/cache';

export interface AuditEntry {
  entity_type: string;
  entity_id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  old_values: string | null;
  new_values: string | null;
}

export interface RequestStore {
  user?: AuthUser;
  /** undefined/null = no row restriction (admins, public auth routes, startup tasks). */
  scope?: AccessScope | null;
  ip?: string;
  userAgent?: string;
  /** Audit rows of writes made inside a transaction, saved after the request succeeds. */
  pendingAudit: AuditEntry[];
  /** Cache tags of writes made inside a transaction, cleared once it has committed. */
  pendingCache?: Set<CacheTag>;
}

export const requestContext = new AsyncLocalStorage<RequestStore>();

/**
 * Runs `fn` without company scoping. Only for checks that must see every row
 * (uniqueness, "is this still in use") and for the auth/user internals.
 */
export async function runUnscoped<T>(fn: () => PromiseLike<T>): Promise<T> {
  const store = requestContext.getStore();
  if (!store) return await fn();
  // `await` inside run() so Prisma's lazy queries execute within this context.
  return requestContext.run({ ...store, scope: null }, async () => await fn());
}
