'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import DatePicker from '@/components/DatePicker';

export default function GradesPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    level: 1,
    description: '',
    grade_category: 'PROFESSIONAL',
    min_salary: '',
    midpoint_salary: '',
    max_salary: '',
    currency: 'USD',
    company_id: '',
    pay_frequency: 'ANNUAL',
    applicable_job_family: '',
    effective_start_date: '',
    effective_end_date: '',
  });

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchGrades();
    }
  }, [isAuthenticated]);

  const fetchGrades = async () => {
    try {
      setLoading(true);
      const response = await apiClient['client'].get('/grades');
      setGrades(response.data);
    } catch (error) {
      console.error('Failed to fetch grades:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient['client'].post('/grades', formData);
      fetchGrades();
      setShowForm(false);
      setFormData({
        name: '',
        code: '',
        level: 1,
        description: '',
        min_salary: '',
        max_salary: '',
        company_id: '',
      } as typeof formData);
    } catch (error) {
      console.error('Failed to create grade:', error);
    }
  };

  if (!isHydrated || !isAuthenticated) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Compensation Grades</h1>
              <p className="text-gray-600 mt-1">Manage salary bands and compensation levels</p>
            </div>
            <div className="flex gap-3">
              <Link href="/hr/organization-management">
                <button className="text-gray-600 hover:text-gray-900">← Back</button>
              </Link>
              <button
                onClick={() => setShowForm(!showForm)}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
              >
                + New Grade
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        {showForm && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Create Grade</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-4 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Company ID *</label><input type="text" value={formData.company_id} onChange={(e) => setFormData({ ...formData, company_id: e.target.value })} placeholder="Company ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Code *</label><input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} placeholder="G3" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Name *</label><input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Senior" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Level *</label><input type="number" value={formData.level} onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Category</label><select value={formData.grade_category} onChange={(e) => setFormData({ ...formData, grade_category: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg"><option>PROFESSIONAL</option><option>MANAGEMENT</option><option>EXECUTIVE</option></select></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Currency</label><input type="text" value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} placeholder="USD" className="w-full px-4 py-2 border border-gray-300 rounded-lg" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Pay Frequency</label><select value={formData.pay_frequency} onChange={(e) => setFormData({ ...formData, pay_frequency: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg"><option>ANNUAL</option><option>MONTHLY</option><option>HOURLY</option></select></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Min Salary</label><input type="number" value={formData.min_salary} onChange={(e) => setFormData({ ...formData, min_salary: e.target.value })} placeholder="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Midpoint Salary</label><input type="number" value={formData.midpoint_salary} onChange={(e) => setFormData({ ...formData, midpoint_salary: e.target.value })} placeholder="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Max Salary</label><input type="number" value={formData.max_salary} onChange={(e) => setFormData({ ...formData, max_salary: e.target.value })} placeholder="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Effective Start Date *</label><DatePicker value={formData.effective_start_date} onChange={(v) => setFormData({ ...formData, effective_start_date: v })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Effective End Date</label><DatePicker value={formData.effective_end_date} onChange={(v) => setFormData({ ...formData, effective_end_date: v })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" /></div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  rows={3}
                />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : grades.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600">No grades found</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Level</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Salary Range</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {grades.map((grade: any) => (
                  <tr key={grade.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm text-gray-900">{grade.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{grade.code}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">Level {grade.level}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">
                      {grade.min_salary} - {grade.max_salary}
                    </td>
                    <td className="px-6 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        grade.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'
                      }`}>
                        {grade.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
