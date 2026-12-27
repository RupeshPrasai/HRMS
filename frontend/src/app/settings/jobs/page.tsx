'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function JobsPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Jobs</h1>
              <p className="text-gray-600 mt-1 font-medium">Manage job definitions and requirements</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8 space-y-6">
          <div className="bg-gradient-to-r from-cyan-50 to-blue-50 p-6 rounded-lg">
            <h2 className="text-2xl font-black text-gray-900 mb-3">Job Definitions</h2>
            <p className="text-gray-700 font-medium">Jobs define the work types and responsibilities within your organization. Each job can have multiple positions.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
              <h3 className="font-black text-lg text-gray-900 mb-4">Job Information</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>💼 Job Code</li>
                <li>💼 Job Title</li>
                <li>💼 Job Description</li>
                <li>💼 Job Family/Category</li>
                <li>💼 Required Qualifications</li>
                <li>💼 Skill Requirements</li>
                <li>💼 Reporting Structure</li>
              </ul>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-lg border border-purple-200">
              <h3 className="font-black text-lg text-gray-900 mb-4">Job Attributes</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>📋 Responsibilities</li>
                <li>📋 Competency Requirements</li>
                <li>📋 Performance Metrics</li>
                <li>📋 Career Progression Path</li>
                <li>📋 Salary Range (linked to grades)</li>
                <li>📋 Department/Division</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
