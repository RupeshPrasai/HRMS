'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function DepartmentsPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Departments</h1>
              <p className="text-gray-600 mt-1 font-medium">Manage organizational departments</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-4">Department Configuration</h2>
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg">
                <p className="text-gray-700 font-medium">Departments are organizational units that group employees and manage specific functions within the organization.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="bg-gradient-to-br from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200">
                <h3 className="font-black text-lg text-gray-900 mb-3">Department Fields</h3>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li>• Department Code</li>
                  <li>• Department Name</li>
                  <li>• Description</li>
                  <li>• Parent Department (for hierarchy)</li>
                  <li>• Manager/Head</li>
                  <li>• Status (Active/Inactive)</li>
                  <li>• Created Date</li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-lg border border-purple-200">
                <h3 className="font-black text-lg text-gray-900 mb-3">Best Practices</h3>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li>• Use consistent naming conventions</li>
                  <li>• Define clear department hierarchies</li>
                  <li>• Link departments to divisions</li>
                  <li>• Assign department managers</li>
                  <li>• Regular audits for accuracy</li>
                  <li>• Document changes</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
