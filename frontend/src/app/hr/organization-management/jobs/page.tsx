'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import DatePicker from '@/components/DatePicker';

export default function JobsPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    job_family_id: '',
    job_function: '',
    responsibilities: '',
    min_experience: 0,
    max_experience: 0,
    min_education: '',
    required_skills: '',
    required_certifications: '',
    job_level: 'JUNIOR',
    default_grade_id: '',
    management_level: 'INDIVIDUAL_CONTRIBUTOR',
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
      fetchJobs();
    }
  }, [isAuthenticated]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const response = await apiClient['client'].get('/jobs');
      setJobs(response.data);
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient['client'].post('/jobs', formData);
      fetchJobs();
      setShowForm(false);
      setFormData({
        name: '',
        code: '',
        description: '',
        job_family_id: '',
        job_function: '',
        responsibilities: '',
        min_experience: 0,
        max_experience: 0,
        min_education: '',
        required_skills: '',
        required_certifications: '',
        job_level: 'JUNIOR',
        default_grade_id: '',
        management_level: 'INDIVIDUAL_CONTRIBUTOR',
        min_salary: 0,
        max_salary: 0,
        effective_start_date: '',
        effective_end_date: '',
      });
    } catch (error) {
      console.error('Failed to create job:', error);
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
              <h1 className="text-3xl font-bold text-gray-900">Jobs</h1>
              <p className="text-gray-600 mt-1">Manage job definitions and requirements</p>
            </div>
            <div className="flex gap-3">
              <Link href="/hr/organization-management">
                <button className="text-gray-600 hover:text-gray-900">← Back</button>
              </Link>
              <button
                onClick={() => setShowForm(!showForm)}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
              >
                + New Job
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
                <h1 className="text-2xl font-bold text-white">New Job</h1>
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
                    form="job-form"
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

              <form id="job-form" onSubmit={handleSubmit} className="p-8 space-y-8">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Basic Details</h2>
                  <div className="grid grid-cols-3 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Effective Start Date</label><DatePicker value={formData.effective_start_date} onChange={(v) => setFormData({ ...formData, effective_start_date: v })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Effective End Date</label><DatePicker value={formData.effective_end_date} onChange={(v) => setFormData({ ...formData, effective_end_date: v })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Code</label><input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} placeholder="SWE-001" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-6 mt-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Name</label><input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Software Engineer" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Job Family</label><select value={formData.job_family_id} onChange={(e) => setFormData({ ...formData, job_family_id: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option value="">Select Job Family</option><option>Engineering</option><option>Finance</option><option>Sales</option></select></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Job Function</label><select value={formData.job_function} onChange={(e) => setFormData({ ...formData, job_function: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option value="">Select Function</option><option>Development</option><option>Management</option><option>QA</option></select></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Job Classification</h2>
                  <div className="grid grid-cols-3 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Job Level</label><select value={formData.job_level} onChange={(e) => setFormData({ ...formData, job_level: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option>JUNIOR</option><option>INTERMEDIATE</option><option>SENIOR</option><option>LEAD</option></select></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Management Level</label><select value={formData.management_level} onChange={(e) => setFormData({ ...formData, management_level: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option>INDIVIDUAL_CONTRIBUTOR</option><option>TEAM_LEAD</option><option>MANAGER</option><option>DIRECTOR</option></select></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Default Grade</label><select value={formData.default_grade_id} onChange={(e) => setFormData({ ...formData, default_grade_id: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option value="">Select Grade</option><option>Grade 1</option><option>Grade 2</option><option>Grade 3</option></select></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Job Description</h2>
                  <div className="space-y-4">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Description</label><textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Detailed job description" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" rows={3} /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Responsibilities</label><textarea value={formData.responsibilities} onChange={(e) => setFormData({ ...formData, responsibilities: e.target.value })} placeholder="Key responsibilities" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" rows={3} /></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Requirements</h2>
                  <div className="grid grid-cols-2 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Minimum Education</label><input type="text" value={formData.min_education} onChange={(e) => setFormData({ ...formData, min_education: e.target.value })} placeholder="Bachelor's Degree" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Required Skills</label><textarea value={formData.required_skills} onChange={(e) => setFormData({ ...formData, required_skills: e.target.value })} placeholder="Comma-separated skills" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" rows={2} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-6 mt-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Required Certifications</label><input type="text" value={formData.required_certifications} onChange={(e) => setFormData({ ...formData, required_certifications: e.target.value })} placeholder="Comma-separated certifications" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div></div>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-6 pb-3 border-b border-gray-200">Experience & Compensation</h2>
                  <div className="grid grid-cols-3 gap-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Min Experience (years)</label><input type="number" value={formData.min_experience} onChange={(e) => setFormData({ ...formData, min_experience: parseInt(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Max Experience (years)</label><input type="number" value={formData.max_experience} onChange={(e) => setFormData({ ...formData, max_experience: parseInt(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div></div>
                  </div>
                  <div className="grid grid-cols-3 gap-6 mt-6">
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Minimum Salary</label><input type="number" value={formData.min_salary} onChange={(e) => setFormData({ ...formData, min_salary: parseInt(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div><label className="block text-sm font-semibold text-gray-700 mb-2">Maximum Salary</label><input type="number" value={formData.max_salary} onChange={(e) => setFormData({ ...formData, max_salary: parseInt(e.target.value) })} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" /></div>
                    <div></div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600">No jobs found</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Job Family</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {jobs.map((job: any) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm text-gray-900">{job.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{job.code}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{job.job_family?.name || 'N/A'}</td>
                    <td className="px-6 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        job.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'
                      }`}>
                        {job.status}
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
