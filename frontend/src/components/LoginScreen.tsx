'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LoginArt } from './LoginArt';
import { DesignKey, LOGIN_DESIGNS } from '@/lib/loginDesigns';

export interface LoginBranding {
  design: DesignKey;
  name: string;
  logo: string;
  supportEmail: string;
  background: string;
}

interface Props {
  branding: LoginBranding;
  /** Absent in the settings preview. */
  onSignIn?: (username: string, password: string) => Promise<void>;
  error?: string;
}

const REMEMBER_KEY = 'hrms-remember-user';

// Pre-filled for now while developing; a production build leaves both fields empty.
const DEFAULT_LOGIN = process.env.NODE_ENV === 'development' ? { username: 'admin', password: 'password123' } : null;

const ICONS = {
  user: 'M20 21v-1a6 6 0 00-6-6h-4a6 6 0 00-6 6v1M12 11a4 4 0 100-8 4 4 0 000 8z',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  people: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.5 2.5-6 6-6s6 2.500 6 6M16 11a3 3 0 000-6M17 14c2.500.5 4 3 4 6',
  chart: 'M5 20v-6M12 20V9M19 20V4',
  star: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z',
  shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5',
  help: 'M4 14v-2a8 8 0 0116 0v2M4 14h3v5H5a1 1 0 01-1-1zM20 14h-3v5h2a1 1 0 001-1z',
};

export type IconName = keyof typeof ICONS;

function Icon({ name, className = 'w-5 h-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export default function LoginScreen({ branding, onSignIn, error }: Props) {
  const d = LOGIN_DESIGNS[branding.design] ?? LOGIN_DESIGNS['corporate-blue'];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!onSignIn) return;
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      setUsername(saved);
      setRemember(true);
    }
    // A remembered user other than the default keeps an empty password.
    if (DEFAULT_LOGIN && (!saved || saved === DEFAULT_LOGIN.username)) {
      setUsername(DEFAULT_LOGIN.username);
      setPassword(DEFAULT_LOGIN.password);
    }
    // Only on first display; the handler's identity does not matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSignIn) return;
    if (remember) localStorage.setItem(REMEMBER_KEY, username);
    else localStorage.removeItem(REMEMBER_KEY);
    setLoading(true);
    try {
      await onSignIn(username, password);
    } finally {
      setLoading(false);
    }
  };

  const name = branding.name.trim();
  const product = /hrms$/i.test(name) ? name : `${name} HRMS`.trim();
  const field = { background: d.fieldBg, border: `1px solid ${d.fieldBorder}`, color: d.cardText };
  const input = 'flex-1 min-w-0 bg-transparent outline-none text-sm py-3';

  return (
    <div className="relative h-full min-h-[inherit] overflow-hidden flex" style={{ background: d.page, color: d.text }}>
      {branding.background ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={branding.background} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: d.veil }} />
        </>
      ) : (
        <LoginArt design={branding.design} />
      )}

      <div className="relative z-10 w-full flex flex-col lg:flex-row items-center justify-between gap-10 px-6 py-10 lg:px-20">
        <div className="w-full max-w-xl">
          <div className="flex items-center gap-4 mb-10">
            {branding.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={branding.logo} alt="" className="w-16 h-16 rounded-xl object-contain p-1" style={{ background: '#fff' }} />
            ) : (
              <span className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl font-black" style={{ background: branding.design === 'campus-navy' ? d.accent : d.button, color: d.buttonText === '#ffffff' && branding.design === 'campus-navy' ? d.page : d.buttonText }}>
                {(name || 'H').charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-xl font-bold leading-tight max-w-[16rem]">{name}</span>
          </div>

          <p className="text-3xl lg:text-4xl font-semibold">Welcome to</p>
          <h1 className={`font-extrabold leading-tight break-words ${product.length > 20 ? 'text-3xl lg:text-4xl' : 'text-4xl lg:text-6xl'}`} style={{ color: d.accent }}>
            {product}
          </h1>
          <p className="mt-4 text-lg lg:text-xl font-medium">{d.tagline}</p>

          <ul className="hidden sm:flex mt-10 gap-3">
            {d.features.map(([icon, label]) => (
              <li key={label} className="w-32 rounded-2xl px-2 py-4 flex flex-col items-center gap-2 text-center text-sm font-semibold backdrop-blur-sm" style={{ background: d.chip }}>
                <span style={{ color: d.accent }}><Icon name={icon} className="w-7 h-7" /></span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="w-full max-w-md shrink-0 rounded-3xl p-8 shadow-2xl backdrop-blur-md" style={{ background: d.card, border: `1px solid ${d.cardBorder}`, color: d.cardText }}>
          <h2 className="text-3xl font-bold">Sign In</h2>
          <p className="text-sm mt-1 mb-6 opacity-80">{d.subtitle}</p>

          {error && (
            <p role="alert" className="mb-4 p-3 rounded-lg text-sm" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c' }}>
              {error}
            </p>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl px-4" style={field}>
              <Icon name="user" />
              <input className={input} style={{ background: 'transparent', border: 0, color: 'inherit', boxShadow: 'none' }} aria-label="Username or email" placeholder="Username or Email" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4" style={field}>
              <Icon name="lock" />
              <input type={show ? 'text' : 'password'} className={input} style={{ background: 'transparent', border: 0, color: 'inherit', boxShadow: 'none' }} aria-label="Password" placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
                <Icon name="eye" />
              </button>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 font-medium" style={{ color: 'inherit' }}>
                <input type="checkbox" className="w-4 h-4" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Remember me
              </label>
              <Link href="/auth/forgot-password" className="font-semibold hover:underline" style={{ color: d.link }}>
                Forgot Password?
              </Link>
            </div>

            <button type="submit" disabled={loading} className="w-full py-3 rounded-xl font-semibold transition hover:brightness-110 disabled:opacity-60" style={{ background: d.button, color: d.buttonText }}>
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 text-sm">
            <Icon name="help" className="w-4 h-4" />
            Need help?
            {branding.supportEmail ? (
              <a href={`mailto:${branding.supportEmail}`} className="font-semibold hover:underline" style={{ color: d.link }}>
                Contact HR Support
              </a>
            ) : (
              <span>Contact HR Support</span>
            )}
          </div>
          <p className="mt-3 text-center text-xs opacity-70">
            Accounts are created by your administrator.{' '}
            <Link href="/auth/register" className="underline">First-time setup</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
