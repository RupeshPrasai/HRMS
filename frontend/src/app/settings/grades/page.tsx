'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function GradesPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Grades</h1>
              <p className="text-gray-600 mt-1 font-medium">Manage compensation grades and salary bands</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8 space-y-6">
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-6 rounded-lg">
            <h2 className="text-2xl font-black text-gray-900 mb-3">Compensation Grades</h2>
            <p className="text-gray-700 font-medium">Grades define compensation levels and salary bands within the organization. They form the basis for consistent, equitable compensation management.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-yellow-50 to-amber-50 p-6 rounded-lg border border-yellow-200">
              <h3 className="font-black text-lg text-gray-900 mb-4">Grade Structure</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>💎 Grade Code</li>
                <li>💎 Grade Name</li>
                <li>💎 Grade Level (1-10)</li>
                <li>💎 Minimum Salary</li>
                <li>💎 Maximum Salary</li>
                <li>💎 Midpoint Salary</li>
                <li>💎 Currency</li>
              </ul>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-red-50 p-6 rounded-lg border border-orange-200">
              <h3 className="font-black text-lg text-gray-900 mb-4">Grade Features</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>✓ Salary Range Bands</li>
                <li>✓ Penetration Analysis</li>
                <li>✓ Compa-ratio Calculations</li>
                <li>✓ Merit Increase Guidelines</li>
                <li>✓ Position Mapping</li>
                <li>✓ Effective Dates</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
