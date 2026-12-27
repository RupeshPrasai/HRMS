'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function ImplementationPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Implementation Guide</h1>
              <p className="text-gray-600 mt-1 font-medium">Step-by-step HRMS implementation sequence</p>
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
            <h2 className="text-2xl font-black text-gray-900 mb-3">Implementation Sequence</h2>
            <p className="text-gray-700 font-medium">Follow this sequence to properly implement your HRMS organization management system.</p>
          </div>

          <div className="space-y-4">
            <div className="bg-white border-l-4 border-green-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-green-600 w-10">1</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Setup Organization & Business Units</h3>
                  <p className="text-sm text-gray-700">Create your organization record and define business units.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-teal-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-teal-600 w-10">2</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Define Divisions & Departments</h3>
                  <p className="text-sm text-gray-700">Create divisions and departments following your organizational structure.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-blue-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-blue-600 w-10">3</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Setup Locations & Branches</h3>
                  <p className="text-sm text-gray-700">Configure physical locations and branch offices.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-purple-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-purple-600 w-10">4</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Create Job Families & Jobs</h3>
                  <p className="text-sm text-gray-700">Define job families and individual job types with requirements.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-pink-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-pink-600 w-10">5</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Setup Compensation Grades</h3>
                  <p className="text-sm text-gray-700">Configure compensation grades and salary bands.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-orange-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-orange-600 w-10">6</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Create Positions</h3>
                  <p className="text-sm text-gray-700">Create approved position slots and link to jobs and grades.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-red-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-red-600 w-10">7</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Load Employee Data</h3>
                  <p className="text-sm text-gray-700">Import employees and assign them to positions with effective dating.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-indigo-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-indigo-600 w-10">8</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Build Organization Tree</h3>
                  <p className="text-sm text-gray-700">Create organizational hierarchy and establish reporting relationships.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-cyan-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-cyan-600 w-10">9</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Setup Approval Workflows</h3>
                  <p className="text-sm text-gray-700">Configure approval processes for organizational changes.</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-l-4 border-lime-500 p-6 rounded-lg">
              <div className="flex items-start gap-4">
                <div className="font-black text-2xl text-lime-600 w-10">10</div>
                <div>
                  <h3 className="font-black text-gray-900 mb-2">Testing & Validation</h3>
                  <p className="text-sm text-gray-700">Test all configurations and validate data integrity.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
