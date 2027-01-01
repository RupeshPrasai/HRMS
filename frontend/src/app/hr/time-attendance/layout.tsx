'use client';

import MenuGate from '@/components/MenuGate';
import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import { DashboardSidebar } from '@/components/DashboardSidebar';
import { TopBar } from '@/components/TopBar';

export default function TimeAttendanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-[#111a3d]" style={{ fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif" }}>
      <DashboardSidebar />

      <div className="ml-[256px] min-h-screen flex flex-col">
        <TopBar />

        <main className="w-full">
          <MenuGate>{children}</MenuGate>
        </main>
      </div>
    </div>
  );
}
