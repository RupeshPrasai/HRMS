'use client';

export default function ImportHoursPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Import Hours</h2>
        <p className="text-gray-600">Import employee hours from external time tracking systems</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-6 p-6 border-2 border-dashed border-blue-300 bg-blue-50 rounded-lg">
          <div className="text-center">
            <p className="text-gray-900 font-medium mb-2">📁 Drop your file here or click to browse</p>
            <p className="text-sm text-gray-600 mb-4">Supported formats: CSV, XLS, XLSX</p>
            <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">
              Choose File
            </button>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Recent Imports</h3>
          <div className="text-center py-8 text-gray-500">
            <p>No imports yet</p>
          </div>
        </div>
      </div>
    </div>
  );
}
