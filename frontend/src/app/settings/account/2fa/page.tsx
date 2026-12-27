'use client';

import { useState } from 'react';

export default function TwoFactorAuthPage() {
  const [enabled, setEnabled] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">2-Step Login</h2>
        <p className="text-gray-600">Enable two-factor authentication for enhanced security</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="space-y-6">
          <div className="pb-6 border-b border-gray-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-gray-900">Two-Factor Authentication</h3>
                <p className="text-sm text-gray-600 mt-1">Require a code from your phone when logging in</p>
              </div>
              <button
                onClick={() => setEnabled(!enabled)}
                className={`px-6 py-2 rounded-lg font-medium transition ${
                  enabled
                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                }`}
              >
                {enabled ? 'Disable' : 'Enable'}
              </button>
            </div>
          </div>

          {enabled && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-900">
                ✓ 2FA is currently enabled for your account
              </p>
            </div>
          )}

          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Backup Codes</h3>
            <p className="text-sm text-gray-600 mb-3">Keep these codes safe. Use them if you lose access to your authentication app.</p>
            <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">
              Generate New Backup Codes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
