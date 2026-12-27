'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function DatabasePage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Database Tables</h1>
              <p className="text-gray-600 mt-1 font-medium">Recommended database schema for HRMS</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8 space-y-6">
          <div className="bg-gradient-to-r from-orange-50 to-red-50 p-6 rounded-lg">
            <h2 className="text-2xl font-black text-gray-900 mb-3">Core Database Tables</h2>
            <p className="text-gray-700 font-medium">The recommended relational database schema for the HRMS system.</p>
          </div>

          <div className="space-y-4">
            <div className="bg-white border-l-4 border-orange-500 p-6 rounded-lg">
              <h3 className="font-black text-gray-900 mb-3">Organization Tables</h3>
              <div className="text-sm text-gray-700 space-y-1 ml-4">
                <p>• organizations</p>
                <p>• business_units</p>
                <p>• divisions</p>
                <p>• departments</p>
                <p>• locations</p>
                <p>• branches</p>
                <p>• cost_centers</p>
              </div>
            </div>

            <div className="bg-white border-l-4 border-purple-500 p-6 rounded-lg">
              <h3 className="font-black text-gray-900 mb-3">Job & Compensation Tables</h3>
              <div className="text-sm text-gray-700 space-y-1 ml-4">
                <p>• job_families</p>
                <p>• jobs</p>
                <p>• grades</p>
                <p>• positions</p>
              </div>
            </div>

            <div className="bg-white border-l-4 border-blue-500 p-6 rounded-lg">
              <h3 className="font-black text-gray-900 mb-3">Employee Tables</h3>
              <div className="text-sm text-gray-700 space-y-1 ml-4">
                <p>• employees</p>
                <p>• employee_assignments</p>
                <p>• organization_trees</p>
                <p>• organization_tree_versions</p>
                <p>• organization_tree_nodes</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
