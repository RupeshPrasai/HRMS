'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { ToastHost } from '@/components/Toast';

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    useAuthStore.getState().hydrate();
  }, []);

  // A temporary password has to be replaced before anything else.
  const mustChange = useAuthStore((s) => !!s.user?.must_change_password);
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (mustChange && pathname !== '/account/password') router.replace('/account/password');
  }, [mustChange, pathname, router]);

  return (
    <>
      {children}
      <ToastHost />
    </>
  );
}
