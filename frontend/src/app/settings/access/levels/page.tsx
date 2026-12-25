'use client';

import { useState } from 'react';

export default function AccessLevelsPage() {
  const [accessLevels] = useState([
    {
      id: 1,
      name: 'Super Admin',
      description: 'Full system access',
      permissions: 'All',
      users: 2,
      status: 'Active',
    },
    {
      id: 2,
      name: 'HR Manager',
      description: 'HR operations and reporting',
      permissions: 'HR, Reporting, Approvals',
      users: 5,
      status: 'Active',
    },
    {
      id: 3,
      name: 'Department Head',
      description: 'Department management',
      permissions: 'Employees, Approvals, Reports',
      users: 12,
      status: 'Active',
    },
    {
      id: 4,
      name: 'Employee',
      description: 'Self-service portal access',
      permissions: 'Profile, Benefits, Requests',
      users: 248,
      status: 'Active',
    },
  ]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Access Levels</h2>
          <p className="text-gray-600 mt-1">Manage user roles and access control</p>
        </div>
        <button className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition">
          + Add Access Level
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Role Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Description</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Permissions</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Users</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {accessLevels.map((level) => (
              <tr key={level.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{level.name}</td>
                <td className="px-6 py-4 text-gray-600">{level.description}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{level.permissions}</td>
                <td className="px-6 py-4 text-gray-600">{level.users}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold text-xs rounded-full">
                    {level.status}
                  </span>
                </td>
                <td className="px-6 py-4 space-x-2">
                  <button className="text-indigo-600 hover:text-indigo-700 font-medium text-sm">Edit</button>
                  {level.name !== 'Super Admin' && (
                    <button className="text-red-600 hover:text-red-700 font-medium text-sm">Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-bold text-gray-900 mb-3">📋 Default Access Levels</h3>
        <p className="text-sm text-gray-700 mb-4">
          The system comes with predefined access levels that can be customized to match your organization's structure.
        </p>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>✓ <strong>Super Admin:</strong> Complete system access and configuration</li>
          <li>✓ <strong>HR Manager:</strong> HR operations, reporting, and approvals</li>
          <li>✓ <strong>Department Head:</strong> Department-level management and approvals</li>
          <li>✓ <strong>Employee:</strong> Self-service access to personal information</li>
        </ul>
      </div>
    </div>
  );
}
