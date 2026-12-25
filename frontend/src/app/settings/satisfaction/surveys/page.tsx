'use client';

import ActionButtons from '@/components/ActionButtons';

export default function SurveysPage() {
  const handleEdit = (id: number) => alert('View Results ' + id);

  const surveys = [
    { id: 1, name: 'Employee Satisfaction Survey', frequency: 'Quarterly', active: true, respondents: 87 },
    { id: 2, name: 'Engagement Survey', frequency: 'Annual', active: true, respondents: 125 },
    { id: 3, name: 'Exit Interview', frequency: 'On Separation', active: true, respondents: 12 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Employee Satisfaction Surveys</h2>
        <p className="text-gray-600">Manage employee feedback and satisfaction surveys</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Create Survey
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Survey Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Frequency</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Respondents</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {surveys.map((survey) => (
                <tr key={survey.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{survey.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{survey.frequency}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                      Active
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{survey.respondents}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(survey.id)}
                      showDelete={false}
                      editTitle="View Results"
                      editIcon="📊"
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
