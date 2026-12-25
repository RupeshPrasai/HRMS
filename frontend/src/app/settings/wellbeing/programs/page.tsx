'use client';

import ActionButtons from '@/components/ActionButtons';

export default function WellbeingProgramsPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const programs = [
    { id: 1, name: 'Fitness Reimbursement', category: 'Health', budget: '$500/year', participants: 45 },
    { id: 2, name: 'Mental Health Support', category: 'Wellness', budget: 'Unlimited', participants: 32 },
    { id: 3, name: 'Nutrition Counseling', category: 'Health', budget: '$300/year', participants: 18 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Wellbeing Programs</h2>
        <p className="text-gray-600">Manage employee wellness and wellbeing initiatives</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Program
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Program Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Category</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Budget</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Participants</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {programs.map((program) => (
                <tr key={program.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{program.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{program.category}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{program.budget}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{program.participants}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(program.id)}
                      onDelete={() => handleDelete(program.id)}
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
