'use client';

import { PageLoader } from '@/components/PageLoader';
import SettingsSidebar from '@/components/SettingsSidebar';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const isEmbedded = searchParams.get('embedded') === 'true';

  useEffect(() => {
    if (isHydrated && !isAuthenticated && !isEmbedded) {
      router.push('/auth/login');
    }
  }, [isHydrated, isAuthenticated, router, isEmbedded]);

  if (!isHydrated || (!isAuthenticated && !isEmbedded)) {
    return <PageLoader />;
  }

  // If embedded in iframe, don't show sidebar
  if (isEmbedded) {
    return (
      <div className="min-h-full bg-white">
        <main className="p-4">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <SettingsSidebar />

      <div className="flex-1 ml-72">
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-8 py-6">
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Settings</h1>
          </div>
        </div>

        <main className="p-8 max-w-6xl mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
