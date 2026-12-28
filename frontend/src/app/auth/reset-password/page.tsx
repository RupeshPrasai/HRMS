'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiClient, getErrorMessage } from '@/lib/api';
import { clearSession } from '@/lib/session';

function ResetForm() {
  const token = useSearchParams().get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return setError('The passwords do not match');
    setError('');
    setLoading(true);
    try {
      const { data } = await apiClient.resetPassword(token, password);
      clearSession(); // the server has ended every session of this account
      setDone(data.message);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not reset the password'));
    } finally {
      setLoading(false);
    }
  };

  const field = (label: string, value: string, onChange: (v: string) => void) => (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <input
        type="password"
        required
        minLength={8}
        maxLength={72}
        autoComplete="new-password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </label>
  );

  if (!token) return <p className="text-sm text-red-700">This reset link is incomplete.</p>;
  if (done) return <p className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">{done}</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <p className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</p>}
      {field('New password (at least 8 characters)', password, setPassword)}
      {field('Confirm password', confirm, setConfirm)}
      <button disabled={loading} className="w-full py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50">
        {loading ? 'Saving...' : 'Set new password'}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-xl p-8 space-y-4">
        <h1 className="text-2xl font-bold text-indigo-600 text-center">Reset password</h1>
        <Suspense>
          <ResetForm />
        </Suspense>
        <p className="text-center text-sm">
          <Link href="/auth/login" className="text-indigo-600 font-semibold">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
