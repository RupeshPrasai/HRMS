'use client';

export default function WelcomeEmailPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome Email</h2>
        <p className="text-gray-600">Configure the welcome email sent to new employees</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Email Subject</label>
          <input
            type="text"
            defaultValue="Welcome to Siddhartha Business Solutions!"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Email Body</label>
          <textarea
            defaultValue="Dear {FIRST_NAME},

Welcome to our company! We're excited to have you on board. Here are some important resources to get you started...

Best regards,
Human Resources Team"
            rows={8}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
          />
        </div>

        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900 font-medium mb-2">Available Variables:</p>
          <p className="text-xs text-blue-800">{'{FIRST_NAME}'} {'{LAST_NAME}'} {'{EMAIL}'} {'{START_DATE}'} {'{MANAGER_NAME}'} {'{DEPARTMENT}'}</p>
        </div>

        <div className="flex gap-3">
          <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            Save Template
          </button>
          <button className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">
            Send Test Email
          </button>
        </div>
      </div>
    </div>
  );
}
