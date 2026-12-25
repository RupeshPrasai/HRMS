'use client';

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Settings</h2>
        <p className="text-gray-600">Configure your HRMS system and manage organizational settings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">🏢</span>
            <h3 className="font-bold text-lg text-gray-900">Organization</h3>
          </div>
          <p className="text-sm text-gray-600">
            Configure company structure, divisions, departments, locations, and business units
          </p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-teal-50 p-6 rounded-lg border border-green-200">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">👥</span>
            <h3 className="font-bold text-lg text-gray-900">HR Management</h3>
          </div>
          <p className="text-sm text-gray-600">
            Manage job families, positions, grades, and employee fields
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-lg border border-purple-200">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">🔒</span>
            <h3 className="font-bold text-lg text-gray-900">Access Control</h3>
          </div>
          <p className="text-sm text-gray-600">
            Manage user roles, permissions, and access levels
          </p>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-6 rounded-lg border border-yellow-200">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">⚙️</span>
            <h3 className="font-bold text-lg text-gray-900">Workflows</h3>
          </div>
          <p className="text-sm text-gray-600">
            Configure approvals, notifications, and email alerts
          </p>
        </div>

        <div className="bg-gradient-to-br from-cyan-50 to-blue-50 p-6 rounded-lg border border-cyan-200">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">🎨</span>
            <h3 className="font-bold text-lg text-gray-900">Customization</h3>
          </div>
          <p className="text-sm text-gray-600">
            Customize branding, email templates, and custom fields
          </p>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-rose-50 p-6 rounded-lg border border-red-200">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">🔌</span>
            <h3 className="font-bold text-lg text-gray-900">Integrations</h3>
          </div>
          <p className="text-sm text-gray-600">
            Connect external apps and manage API integrations
          </p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-bold text-gray-900 mb-3">📋 Quick Start</h3>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>✓ Start by configuring your organization structure in the Organization section</li>
          <li>✓ Set up HR roles and positions in HR Management</li>
          <li>✓ Configure access control for your users</li>
          <li>✓ Customize workflows and notifications to match your business processes</li>
          <li>✓ Personalize the system with your branding</li>
        </ul>
      </div>
    </div>
  );
}
