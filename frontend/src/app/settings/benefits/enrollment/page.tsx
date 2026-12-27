'use client';

export default function BenefitsEnrollmentPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Benefits Enrollment</h2>
        <p className="text-gray-600">Manage open enrollment periods and employee benefits selection</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-600 mb-1">Current Enrollment Period</p>
          <p className="text-2xl font-bold text-gray-900">Jan 1 - Jan 31, 2025</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-600 mb-1">Employees Enrolled</p>
          <p className="text-2xl font-bold text-gray-900">145 / 200</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-600 mb-1">Completion Rate</p>
          <p className="text-2xl font-bold text-green-600">72.5%</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Enrollment Actions</h3>
        </div>
        <div className="space-y-3">
          <button className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-left">
            → Open New Enrollment Period
          </button>
          <button className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-left">
            → Send Enrollment Reminders
          </button>
          <button className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-left">
            → View Enrollment Status
          </button>
        </div>
      </div>
    </div>
  );
}
