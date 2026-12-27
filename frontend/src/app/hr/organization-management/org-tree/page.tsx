'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import Link from 'next/link';

export default function OrgTreePage() {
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
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Organization Tree</h1>
              <p className="text-gray-600 mt-1">Versioned hierarchy with approval workflow</p>
            </div>
            <Link href="/hr/organization-management">
              <button className="text-gray-600 hover:text-gray-900">← Back</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-600 text-lg">Organization Tree Builder is coming soon</p>
          <p className="text-gray-500 text-sm mt-2">Interactive hierarchy visualization with drag-drop capability</p>
        </div>
      </main>
    </div>
  );
}
