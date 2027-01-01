'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { PageLoader } from '@/components/PageLoader';
import EyeButton from '@/components/EyeButton';
import PasswordStrength from '@/components/PasswordStrength';

const EMPTY = { current: '', next: '', confirm: '' };

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, isHydrated, checkAuth, logout } = useAuthStore();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState<Partial<Record<keyof typeof EMPTY, boolean>>>({});

  useEffect(() => {
    if (isHydrated && !user) router.replace('/auth/login');
  }, [isHydrated, user, router]);

  if (!user) return <PageLoader />;
  const forced = !!user.must_change_password;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.next !== form.confirm) return setError('The new passwords do not match');
    setError('');
    setSaving(true);
    try {
      await apiClient.changePassword(form.current, form.next);
      await checkAuth();
      router.push('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not change the password'));
      setSaving(false);
    }
  };

  const field = (label: string, key: keyof typeof EMPTY, props: object) => (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <span className="relative mt-1 block">
        <input
          type={shown[key] ? 'text' : 'password'}
          required
          maxLength={72}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className="w-full pl-4 pr-11 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
          {...props}
        />
        <span className="absolute inset-y-0 right-1 flex items-center">
          <EyeButton shown={!!shown[key]} onClick={() => setShown({ ...shown, [key]: !shown[key] })} />
        </span>
      </span>
    </label>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-md bg-white rounded-xl border border-gray-200 p-8 space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Change password</h1>
        {forced && <p className="text-sm text-gray-600">You signed in with a temporary password. Set your own to continue.</p>}
        {error && <p className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</p>}
        {field(forced ? 'Temporary password' : 'Current password', 'current', { autoComplete: 'current-password' })}
        {field('New password (at least 8 characters)', 'next', { autoComplete: 'new-password', minLength: 8 })}
        <PasswordStrength password={form.next} />
        {field('Confirm new password', 'confirm', { autoComplete: 'new-password', minLength: 8 })}
        <button disabled={saving} className="w-full py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50">
          {saving ? 'Saving...' : 'Change password'}
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!forced) return router.back();
            await logout();
            window.location.href = '/auth/login';
          }}
          className="w-full text-sm font-semibold text-gray-600"
        >
          {forced ? 'Sign out' : 'Cancel'}
        </button>
      </form>
    </div>
  );
}
