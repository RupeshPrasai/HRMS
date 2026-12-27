'use client';

import { PageLoader } from '@/components/PageLoader';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';
import Link from 'next/link';

export default function DesignPrinciplesPage() {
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
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Design Principles & Organization Model</h1>
              <p className="text-gray-600 mt-1 font-medium">Understanding HRMS organizational structure</p>
            </div>
            <Link href="/dashboard">
              <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back to Dashboard</button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <div className="prose max-w-none">
            <h2 className="text-2xl font-black text-gray-900 mb-6">Design Principles</h2>
            <div className="space-y-4 text-gray-700">
              <p>
                The HRMS Organization Management system follows enterprise best practices for structuring organizational hierarchies, roles, and compensation structures.
              </p>
              <div className="bg-gradient-to-r from-teal-50 to-blue-50 p-6 rounded-lg">
                <h3 className="font-black text-lg text-gray-900 mb-4">Key Principles:</h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-start gap-3">
                    <span className="font-black text-teal-600 mt-1">•</span>
                    <span><strong>Hierarchical Structure:</strong> Support multi-level organizational hierarchies with clear reporting relationships.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-black text-teal-600 mt-1">•</span>
                    <span><strong>Versioning & Effective Dating:</strong> Track organizational changes over time with version control.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-black text-teal-600 mt-1">•</span>
                    <span><strong>Approval Workflows:</strong> Implement approval processes for significant organizational changes.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-black text-teal-600 mt-1">•</span>
                    <span><strong>Scalability:</strong> Support organizations with 20,000+ employees.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-black text-teal-600 mt-1">•</span>
                    <span><strong>Master Data Management:</strong> Centralized management of organizational entities and relationships.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
