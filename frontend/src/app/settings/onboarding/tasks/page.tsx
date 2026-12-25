'use client';

import ActionButtons from '@/components/ActionButtons';

export default function OnboardingTasksPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const tasks = [
    { id: 1, name: 'Create Employee Account', category: 'IT Setup', days: 0, mandatory: true },
    { id: 2, name: 'Issue Company Equipment', category: 'Equipment', days: 1, mandatory: true },
    { id: 3, name: 'Complete Orientation', category: 'Training', days: 3, mandatory: true },
    { id: 4, name: 'Benefits Enrollment', category: 'HR', days: 5, mandatory: false },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Onboarding Tasks</h2>
        <p className="text-gray-600">Configure tasks and checklist items for new employee onboarding</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Task
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Task Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Category</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Days from Start</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Mandatory</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{task.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{task.category}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">Day {task.days}</td>
                  <td className="px-6 py-4 text-sm">
                    <input type="checkbox" checked={task.mandatory} readOnly className="w-4 h-4" />
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(task.id)}
                      onDelete={() => handleDelete(task.id)}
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
