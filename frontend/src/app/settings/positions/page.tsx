'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function PositionsPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Positions</h1>
              <p className="text-gray-600 mt-1 font-medium">Manage approved job slots and vacancies</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8 space-y-6">
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-lg">
            <h2 className="text-2xl font-black text-gray-900 mb-3">Approved Job Positions</h2>
            <p className="text-gray-700 font-medium">Positions are approved, funded job slots within the organization. Each position is linked to a job and grade level.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border-l-4 border-indigo-500 p-6 rounded-lg">
              <h3 className="font-black text-lg text-gray-900 mb-4">Position Details</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>📌 Position Code</li>
                <li>📌 Position Title</li>
                <li>📌 Job Link</li>
                <li>📌 Grade/Level</li>
                <li>📌 Department/Division</li>
                <li>📌 Reporting Manager</li>
                <li>📌 Budget Allocation</li>
              </ul>
            </div>

            <div className="bg-white border-l-4 border-purple-500 p-6 rounded-lg">
              <h3 className="font-black text-lg text-gray-900 mb-4">Position Lifecycle</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>✓ Open - Position Available</li>
                <li>✓ Filled - Employee Assigned</li>
                <li>✓ On Hold - Temporarily Frozen</li>
                <li>✓ Closed - No Longer Available</li>
                <li>✓ Approved Status</li>
                <li>✓ Effective Dating</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
