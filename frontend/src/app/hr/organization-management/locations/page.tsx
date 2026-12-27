'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Locations are managed on the settings page, which is scoped to the selected company.
export default function LocationsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/settings/organization/locations');
  }, [router]);
  return <div className="text-center pt-20">Redirecting...</div>;
}
