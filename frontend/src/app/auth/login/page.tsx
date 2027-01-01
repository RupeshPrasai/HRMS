'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import LoginScreen, { LoginBranding } from '@/components/LoginScreen';
import { PageLoader } from '@/components/PageLoader';

// Shown if the branding cannot be loaded, so signing in still works.
const FALLBACK: LoginBranding = { design: 'corporate-blue', name: '', logo: '', supportEmail: '', background: '' };

export default function LoginPage() {
  const [branding, setBranding] = useState<LoginBranding | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    if (isHydrated && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    apiClient
      .getLoginPage()
      .then(({ data }) => setBranding(data))
      .catch(() => setBranding(FALLBACK));
  }, []);

  const signIn = async (username: string, password: string) => {
    setError('');
    try {
      await login(username, password);
      router.push('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed. Please try again.'));
    }
  };

  if (!branding) return <PageLoader />;

  return (
    <div className="min-h-screen grid">
      <LoginScreen branding={branding} onSignIn={signIn} error={error} />
    </div>
  );
}
