'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

/** Form key -> none | view | edit | edit-approval, from the person's own access level. */
export type FieldAccess = Record<string, string>;

/** A field the level does not list is view only. */
export const accessFor = (access: FieldAccess | null, key: string): string => access?.[key] ?? 'view';

/**
 * The signed-in person's access on their own record. self is false for administrators and for
 * anyone else's record. Until ready, a self record is locked.
 */
export function useOwnFieldAccess(employeeId?: string) {
  const user = useAuthStore((s) => s.user);
  const self = !!user && !user.roles?.includes('Admin') && !!employeeId && user.employee_id === employeeId;
  const [access, setAccess] = useState<FieldAccess | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!self) return;
    setLoaded(false);
    apiClient
      .getMyFieldAccess()
      .then(({ data }) => setAccess(data.access))
      .catch(() => setAccess({}))
      .finally(() => setLoaded(true));
  }, [self]);

  const ready = !self || loaded;
  return {
    self,
    ready,
    access,
    hasEdit: !!access && Object.values(access).includes('edit'),
    hidden: (key: string) => self && ready && accessFor(access, key) === 'none',
    locked: (key: string) => self && (!ready || accessFor(access, key) !== 'edit'),
  };
}
