'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import DatePicker from '@/components/DatePicker';

export default function PositionsPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    job_id: '',
    grade_id: '',
    business_unit_id: '',
    reports_to_position_id: '',
    position_manager_id: '',
    position_type: 'FULL_TIME',
    hiring_status: 'OPEN',
    headcount: 1,
    fte: 1,
    min_salary: 0,
    max_salary: 0,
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
      fetchPositions();
    }
  }, [isAuthenticated]);

  const fetchPositions = async () => {
    try {
      setLoading(true);
      const response = await apiClient['client'].get('/positions');
      setPositions(response.data);
    } catch (error) {
      console.error('Failed to fetch positions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient['client'].post('/positions', formData);
      fetchPositions();
      setShowForm(false);
      setFormData({
        name: '',
        code: '',
        description: '',
        job_id: '',
        grade_id: '',
        business_unit_id: '',
        reports_to_position_id: '',
        position_manager_id: '',
        position_type: 'FULL_TIME',
        hiring_status: 'OPEN',
        headcount: 1,
        fte: 1,
        min_salary: 0,
        max_salary: 0,
        effective_start_date: '',
        effective_end_date: '',
      });
    } catch (error) {
      console.error('Failed to create position:', error);
    } finally {
      setSubmitting(false);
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
              <h1 className="text-3xl font-bold text-gray-900">Positions</h1>
              <p className="text-gray-600 mt-1">Manage approved job slots and vacancies</p>
            </div>
            <div className="flex gap-3">
              <Link href="/hr/organization-management">
                <button className="text-gray-600 hover:text-gray-900">← Back</button>
              </Link>
              <button
                onClick={() => setShowForm(!showForm)}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
              >
                + New Position
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-8 py-12">
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto w-full max-w-5xl">
              <div className="sticky top-0 bg-gradient-to-r from-slate-800 to-slate-900 px-8 py-6 flex justify-between items-center border-b border-slate-700">
                <h1 className="text-2xl font-bold text-white">New Position</h1>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-6 py-2 border border-slate-600 text-slate-200 rounded-lg hover:bg-slate-700 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="position-form"
                    disabled={submitting}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Saving...
                      </>
                    ) : (
                      'Submit'
                    )}
                  </button>
                </div>
              </div>

              <form id="position-form" onSubmit={handleSubmit} className="p-8 space-y-8">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Basic Details</h2>
                  <div className="grid grid-cols-3 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Code</label><input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} placeholder="POS-001" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Name</label><input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Senior Developer" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Type</label><select value={formData.position_type} onChange={(e) => setFormData({ ...formData, position_type: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option>FULL_TIME</option><option>PART_TIME</option><option>CONTRACT</option><option>TEMPORARY</option></select></div>
                  </div>
                  <div className="grid grid-cols-3 gap-6 mt-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Job ID</label><select value={formData.job_id} onChange={(e) => setFormData({ ...formData, job_id: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required><option value="">Select Job</option><option>JOB-001</option><option>JOB-002</option></select></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Grade ID</label><select value={formData.grade_id} onChange={(e) => setFormData({ ...formData, grade_id: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required><option value="">Select Grade</option><option>GRADE-1</option><option>GRADE-2</option></select></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Hiring Status</label><select value={formData.hiring_status} onChange={(e) => setFormData({ ...formData, hiring_status: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option>OPEN</option><option>FILLED</option><option>CLOSED</option><option>ON_HOLD</option></select></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Organization Structure</h2>
                  <div className="grid grid-cols-3 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Business Unit</label><input type="text" value={formData.business_unit_id} onChange={(e) => setFormData({ ...formData, business_unit_id: e.target.value })} placeholder="Unit ID" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Reports To Position</label><input type="text" value={formData.reports_to_position_id} onChange={(e) => setFormData({ ...formData, reports_to_position_id: e.target.value })} placeholder="Position ID" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Position Manager</label><input type="text" value={formData.position_manager_id} onChange={(e) => setFormData({ ...formData, position_manager_id: e.target.value })} placeholder="Manager ID" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Staffing & FTE</h2>
                  <div className="grid grid-cols-3 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Headcount</label><input type="number" value={formData.headcount} onChange={(e) => setFormData({ ...formData, headcount: parseInt(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">FTE</label><input type="number" step="0.1" value={formData.fte} onChange={(e) => setFormData({ ...formData, fte: parseFloat(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Compensation</h2>
                  <div className="grid grid-cols-2 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Minimum Salary</label><input type="number" value={formData.min_salary} onChange={(e) => setFormData({ ...formData, min_salary: parseInt(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Maximum Salary</label><input type="number" value={formData.max_salary} onChange={(e) => setFormData({ ...formData, max_salary: parseInt(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Effective Dates</h2>
                  <div className="grid grid-cols-2 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Effective Start Date</label><DatePicker value={formData.effective_start_date} onChange={(v) => setFormData({ ...formData, effective_start_date: v })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Effective End Date</label><DatePicker value={formData.effective_end_date} onChange={(v) => setFormData({ ...formData, effective_end_date: v })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Additional Information</h2>
                  <div><label className="block text-sm font-semibold text-gray-700 mb-2">Description</label><textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Position description" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" rows={3} /></div>
                </div>
              </form>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : positions.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600">No positions found</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Type</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Hiring Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {positions.map((position: any) => (
                  <tr key={position.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm text-gray-900">{position.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{position.code}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{position.position_type}</td>
                    <td className="px-6 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        position.hiring_status === 'OPEN' ? 'bg-blue-50 text-blue-700' : 'bg-gray-50 text-gray-700'
                      }`}>
                        {position.hiring_status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        position.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'
                      }`}>
                        {position.status}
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
