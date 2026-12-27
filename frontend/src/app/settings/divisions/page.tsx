'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function DivisionsPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Divisions</h1>
              <p className="text-gray-600 mt-1 font-medium">Configure organizational divisions</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h2 className="text-2xl font-black text-gray-900 mb-6">Division Management</h2>
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-teal-50 to-blue-50 p-6 rounded-lg">
              <p className="text-gray-700 font-medium">Divisions represent larger organizational groupings, typically grouping multiple departments. They form the intermediate level between business units and departments.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border-l-4 border-teal-500 p-6 rounded-lg">
                <h3 className="font-black text-lg text-gray-900 mb-4">Division Hierarchy</h3>
                <div className="space-y-3 text-sm text-gray-700">
                  <p><strong>Organization →</strong></p>
                  <p><strong>Business Units →</strong></p>
                  <p><strong>Divisions →</strong></p>
                  <p><strong>Departments →</strong></p>
                  <p><strong>Teams/Employees</strong></p>
                </div>
              </div>

              <div className="bg-white border-l-4 border-purple-500 p-6 rounded-lg">
                <h3 className="font-black text-lg text-gray-900 mb-4">Division Features</h3>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li>✓ Parent-child relationships</li>
                  <li>✓ Business unit linking</li>
                  <li>✓ Departmental grouping</li>
                  <li>✓ Cost center allocation</li>
                  <li>✓ Reporting structures</li>
                  <li>✓ Status management</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
