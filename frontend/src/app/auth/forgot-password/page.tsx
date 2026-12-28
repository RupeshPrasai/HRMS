'use client';

import { useState } from 'react';
import Link from 'next/link';
import { apiClient, getErrorMessage } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await apiClient.forgotPassword(email);
      setMessage(data.message);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send the request. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-xl p-8 space-y-4">
        <h1 className="text-2xl font-bold text-indigo-600 text-center">Forgot password</h1>
        {error && <p className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</p>}
        {message ? (
          <p className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">{message}</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>
            <button disabled={loading} className="w-full py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        )}
        <p className="text-center text-sm">
          <Link href="/auth/login" className="text-indigo-600 font-semibold">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
