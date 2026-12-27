'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function NavigationPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">HRMS Navigation</h1>
              <p className="text-gray-600 mt-1 font-medium">Recommended navigation structure for HRMS</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8 space-y-6">
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-lg">
            <h2 className="text-2xl font-black text-gray-900 mb-3">Navigation Hierarchy</h2>
            <p className="text-gray-700 font-medium">The recommended HRMS navigation structure for optimal user experience.</p>
          </div>

          <div className="bg-white border-l-4 border-teal-500 p-6 rounded-lg">
            <h3 className="font-black text-gray-900 mb-4">Main Menu Structure</h3>
            <ul className="space-y-2 text-sm text-gray-700 ml-4">
              <li>🏗️ <strong>Organization Setup</strong>
                <ul className="ml-4 mt-2 space-y-1">
                  <li>• Business Units</li>
                  <li>• Divisions</li>
                  <li>• Locations</li>
                  <li>• Departments</li>
                </ul>
              </li>
              <li className="mt-4">💼 <strong>Jobs & Compensation</strong>
                <ul className="ml-4 mt-2 space-y-1">
                  <li>• Job Families</li>
                  <li>• Jobs</li>
                  <li>• Grades</li>
                  <li>• Positions</li>
                </ul>
              </li>
              <li className="mt-4">👥 <strong>Employees</strong>
                <ul className="ml-4 mt-2 space-y-1">
                  <li>• Directory</li>
                  <li>• Assignments</li>
                  <li>• Organization Chart</li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
