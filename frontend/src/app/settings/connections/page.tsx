'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function ConnectionsPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Module Connections</h1>
              <p className="text-gray-600 mt-1 font-medium">Understanding how HRMS modules connect</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8 space-y-8">
          <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-lg">
            <h2 className="text-2xl font-black text-gray-900 mb-3">Module Integration Map</h2>
            <p className="text-gray-700 font-medium">All HRMS modules work together to create a cohesive organizational management system.</p>
          </div>

          <div className="space-y-6">
            <div className="bg-white border-l-4 border-teal-500 p-6 rounded-lg">
              <h3 className="font-black text-lg text-gray-900 mb-3">Organization → Departments</h3>
              <p className="text-sm text-gray-700">Organizations contain multiple departments. Departments inherit organizational policies and reporting structures.</p>
            </div>

            <div className="bg-white border-l-4 border-blue-500 p-6 rounded-lg">
              <h3 className="font-black text-lg text-gray-900 mb-3">Departments → Divisions</h3>
              <p className="text-sm text-gray-700">Departments are grouped into Divisions. Divisions manage multiple departments and report to Business Units.</p>
            </div>

            <div className="bg-white border-l-4 border-purple-500 p-6 rounded-lg">
              <h3 className="font-black text-lg text-gray-900 mb-3">Jobs → Positions → Employees</h3>
              <p className="text-sm text-gray-700">Jobs define work types. Positions are instances of jobs with specific grades and locations. Employees fill positions.</p>
            </div>

            <div className="bg-white border-l-4 border-pink-500 p-6 rounded-lg">
              <h3 className="font-black text-lg text-gray-900 mb-3">Locations → Branches</h3>
              <p className="text-sm text-gray-700">Locations represent physical sites. Branches group locations by geography. Positions and employees are assigned to locations.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
