'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { PageLoader } from '@/components/PageLoader';

/** "Info" opens the signed-in person's own employee record. It is view only: canEditEmployees() blocks editing one's own record. */
export default function MyInfoPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  useEffect(() => {
    if (isHydrated && user?.employee_id) router.replace(`/hr/people/employees/${user.employee_id}`);
  }, [isHydrated, user, router]);

  if (isHydrated && !user?.employee_id) {
    return (
      <div className="p-8 text-gray-700">
        Your account is not linked to an employee record, so there is no personal information to show. Ask an administrator to link it.
      </div>
    );
  }
  return <PageLoader />;
}
