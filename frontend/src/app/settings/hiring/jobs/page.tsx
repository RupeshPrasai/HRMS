'use client';

import ActionButtons from '@/components/ActionButtons';

export default function HiringJobsPage() {
  const handleEdit = (id: number) => alert('View ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Close?')) alert('Closed!');
  };

  const jobs = [
    { id: 1, title: 'Senior Software Engineer', department: 'Engineering', status: 'Open', applicants: 12 },
    { id: 2, title: 'Product Manager', department: 'Product', status: 'Open', applicants: 8 },
    { id: 3, title: 'UX Designer', department: 'Design', status: 'Closed', applicants: 15 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Job Postings</h2>
        <p className="text-gray-600">Manage job openings and recruitment</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Post New Job
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Job Title</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Department</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Applicants</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{job.title}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{job.department}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      job.status === 'Open' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {job.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{job.applicants}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(job.id)}
                      onDelete={() => handleDelete(job.id)}
                      editTitle="View"
                      deleteTitle="Close"
                      editIcon="👁️"
                      deleteIcon="✕"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
