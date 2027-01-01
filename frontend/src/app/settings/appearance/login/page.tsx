'use client';

import { useEffect, useRef, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import LoginScreen, { LoginBranding } from '@/components/LoginScreen';
import { ToastContainer, useToast } from '@/components/Toast';
import { DesignKey, LOGIN_DESIGNS } from '@/lib/loginDesigns';
import { buildRows, orgScopeId } from '@/lib/companyScope';

interface Config extends LoginBranding {
  /** "org:<id>" / "company:<id>"; empty = first organization. */
  brand: string;
}

interface Org {
  id: string;
  name: string;
  companies?: { id: string; name: string; parent_company_id?: string | null }[];
}

/** A company menu that looks like the one in the top bar. */
function BrandPicker({ orgs, value, disabled, onChange }: { orgs: Org[]; value: string; disabled: boolean; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  // Nothing saved means "All Companies"; the sign-in page then uses the first organization.
  const current = value;
  let label = 'All Companies';
  orgs.forEach((o) => {
    if (current === orgScopeId(o.id)) label = o.name;
    o.companies?.forEach((c) => {
      if (current === `company:${c.id}`) label = c.name;
    });
  });

  const option = (key: string, name: string, className: string, depth = 0) => (
    <button key={key} type="button" aria-pressed={current === key}
      onClick={() => {
        setOpen(false);
        if (key !== current) onChange(key);
      }}
      className={`w-full flex items-center justify-between gap-2 py-2 pr-4 text-left text-gray-900 hover:bg-gray-100 ${className}`}
      style={{ paddingLeft: 16 + depth * 16 }}>
      <span className="truncate">
        {depth > 0 && <span className="text-gray-400 mr-1" aria-hidden="true">↳</span>}
        {name}
      </span>
      {current === key && <span className="text-indigo-600 shrink-0" aria-hidden="true">✓</span>}
    </button>
  );

  return (
    <div ref={box} className="relative w-full max-w-md mb-6">
      <button id="login-brand" type="button" disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm font-semibold text-gray-900 disabled:opacity-60">
        <span className="truncate">{label}</span>
        <span className="text-gray-500" aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-full max-h-96 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-lg py-2 z-50">
          {option('', 'All Companies', 'text-sm font-semibold')}
          {orgs.map((o) => (
            <div key={o.id} className="mt-1 border-t border-gray-200 pt-1">
              {option(orgScopeId(o.id), o.name, 'text-xs font-bold uppercase tracking-wide')}
              {buildRows(o.companies || []).map(({ company, depth }) => option(`company:${company.id}`, company.name, 'text-sm', depth))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const WIDTH = 1280;
const HEIGHT = 720;

/** The real sign-in page drawn at desktop size and scaled to fit its box. */
function Preview({ branding }: { branding: LoginBranding }) {
  const box = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.firstElementChild?.setAttribute('inert', '');
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / WIDTH));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={box} className="block relative w-full overflow-hidden rounded-lg pointer-events-none text-left" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }} aria-hidden="true">
      <span className="grid absolute top-0 left-0 origin-top-left" style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})` }}>
        <LoginScreen branding={branding} />
      </span>
    </span>
  );
}

const toJpeg = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.onload = () => {
      const scale = Math.min(1, 1600 / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      // Lower the quality until it fits the server's limit.
      for (let q = 0.85; q > 0.3; q -= 0.1) {
        const data = canvas.toDataURL('image/jpeg', q);
        if (data.length <= 900000) return resolve(data);
      }
      reject(new Error('The picture is too large. Choose a smaller one.'));
    };
    img.src = url;
  });

export default function LoginPageSettings() {
  const isAdmin = useAuthStore((s) => !!s.user?.roles?.includes('Admin'));
  const [config, setConfig] = useState<Config | null>(null);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => {
    apiClient
      .getLoginPage()
      .then(({ data }) => setConfig(data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load the sign-in page settings')));
    apiClient
      .getOrganizations()
      .then(({ data }) => setOrgs(data))
      .catch((err) => addToast(getErrorMessage(err, 'Failed to load company names'), 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <p className="p-8 text-red-700">{error}</p>;
  if (!config) return <p className="p-8 text-gray-600">Loading...</p>;

  const save = async (patch: Partial<Config>) => {
    const next = { ...config, ...patch };
    setSaving(true);
    try {
      const { data } = await apiClient.saveLoginPage({ design: next.design, brand: next.brand, background: next.background });
      setConfig(data);
      addToast('Sign-in page updated', 'success');
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to save'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      await save({ background: await toJpeg(file) });
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to process the picture', 'error');
    }
  };

  const disabled = saving || !isAdmin;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Sign-in Page</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">
        The design everyone sees when signing in. The company name and logo come from Settings → Organization → Company Info.
        {!isAdmin && ' Only an administrator can change it.'}
      </p>

      <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="login-brand">Company on sign-in page</label>
      <BrandPicker orgs={orgs} value={config.brand} disabled={disabled} onChange={(brand) => save({ brand })} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {(Object.keys(LOGIN_DESIGNS) as DesignKey[]).map((key) => {
          const active = config.design === key;
          return (
            <button key={key} type="button" disabled={disabled} aria-pressed={active} onClick={() => save({ design: key })}
              className={`rounded-xl border-2 p-3 text-center transition ${active ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
              <Preview branding={{ ...config, design: key }} />
              <span className="block mt-2 text-sm font-medium text-gray-800">{LOGIN_DESIGNS[key].label}</span>
              {active && <span className="block text-xs text-indigo-700">Selected</span>}
            </button>
          );
        })}
      </div>

      <h2 className="text-lg font-bold text-gray-900 mt-8">Background photo</h2>
      <p className="text-sm text-gray-600 mt-1 mb-3">Optional. Replaces the drawing of the selected design with your own picture.</p>
      <div className="flex items-center gap-4">
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={disabled} onChange={pickPhoto} aria-label="Background photo" />
        {config.background && (
          <button type="button" disabled={disabled} onClick={() => save({ background: '' })} className="text-sm text-red-600 font-medium">
            Remove photo
          </button>
        )}
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
