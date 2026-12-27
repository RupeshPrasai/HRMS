'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Business units are managed on the settings page, which supports company scope.
export default function BusinessUnitsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/settings/organization/business-units');
  }, [router]);
  return <div className="text-center pt-20">Redirecting...</div>;
}
