'use client';

import { useState } from 'react';
import EyeButton from '@/components/EyeButton';

/** A generated password, shown once: the server keeps only its hash. */
export default function TemporaryPassword({ username, password, onClose, mustChange = true }: { username: string; password: string; onClose: () => void; mustChange?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <div role="status" className="p-4 bg-amber-50 border border-amber-300 rounded-lg text-sm text-gray-900">
      <p className="font-semibold">{mustChange ? 'Temporary password' : 'Password'} for {username}</p>
      <p className="mt-2 flex flex-wrap items-center gap-2">
        <code className="px-3 py-1.5 bg-white border border-gray-300 rounded font-mono text-base select-all">{shown ? password : '•'.repeat(password.length)}</code>
        <EyeButton shown={shown} onClick={() => setShown(!shown)} />
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(password).then(() => setCopied(true))}
          className="px-3 py-1.5 border border-gray-300 bg-white rounded-lg font-semibold"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" onClick={onClose} className="px-3 py-1.5 font-semibold text-gray-700">
          Done
        </button>
      </p>
      <p className="mt-2 text-gray-600">Give it to the user now. It cannot be shown again{mustChange ? ', and they must change it when they sign in' : ''}.</p>
    </div>
  );
}
