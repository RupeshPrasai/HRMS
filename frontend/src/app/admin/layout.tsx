'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import { DashboardSidebar } from '@/components/DashboardSidebar';

export default function AdminLayout({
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
    return <div className="text-center pt-20">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-[#111a3d]" style={{ fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif" }}>
      <DashboardSidebar />

      <div className="ml-[232px] min-h-screen flex flex-col">
        <header className="h-[72px] bg-white border-b border-[#e6e9f2] flex items-center px-8 sticky top-0 z-30">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="text-[#c4cad9]">Administration</span>
          </div>
        </header>

        <main className="w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
