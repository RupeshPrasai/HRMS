'use client';

import { useEffect, useState } from 'react';

interface Props {
  /** localStorage key that remembers the options the user adds, so they are there next time. */
  storageKey: string;
  /** Built-in options. */
  defaults: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Singular noun for the tooltip / input placeholder, e.g. "skill type". */
  noun: string;
  inputClass: string;
}

/** A dropdown with a "+" button to add a new option (same pattern as Ownership in Company Info). */
export default function SelectWithAdd({ storageKey, defaults, value, onChange, placeholder, noun, inputClass }: Props) {
  const [custom, setCustom] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      setCustom(Array.isArray(stored) ? stored.filter((v) => typeof v === 'string') : []);
    } catch {
      setCustom([]);
    }
  }, [storageKey]);

  const options = Array.from(
    new Map(
      [...defaults, ...custom, value]
        .map((v) => (v || '').trim())
        .filter(Boolean)
        .map((v) => [v.toLowerCase(), v] as [string, string])
    ).values()
  );

  const add = () => {
    const v = draft.trim();
    if (!v) return;
    const existing = options.find((o) => o.toLowerCase() === v.toLowerCase());
    if (existing) {
      onChange(existing);
    } else {
      const next = [...custom, v];
      setCustom(next);
      localStorage.setItem(storageKey, JSON.stringify(next));
      onChange(v);
    }
    setDraft('');
    setAdding(false);
  };

  return (
    <div>
      <div className="flex gap-2">
        <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setAdding(!adding)}
          className="shrink-0 w-11 rounded-lg bg-indigo-600 text-white text-xl font-semibold hover:bg-indigo-700 transition"
          title={`Add new ${noun}`}
          aria-label={`Add new ${noun}`}
        >
          +
        </button>
      </div>
      {adding && (
        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            placeholder={`New ${noun}`}
            className={inputClass}
            autoFocus
          />
          <button type="button" onClick={add} className="shrink-0 px-4 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition">
            Add
          </button>
          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setDraft('');
            }}
            className="shrink-0 px-4 rounded-lg bg-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-300 transition"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
