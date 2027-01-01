'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  /** localStorage key that remembers the options the user adds, so they are there next time. */
  storageKey: string;
  /** Built-in options. */
  defaults: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Singular noun for the "New ..." placeholder, e.g. "skill type". */
  noun: string;
  inputClass: string;
  /** Several can be ticked; the value is then the names separated by commas. */
  multiple?: boolean;
  /** The caller keeps new options (and passes them in defaults) instead of this browser list. */
  onAdd?: (value: string) => void;
}

/** A dropdown with an ✕ to empty it and "Add..." at the foot of its list for a new option. */
export default function SelectWithAdd({ storageKey, defaults, value, onChange, placeholder, noun, inputClass, multiple, onAdd }: Props) {
  const [custom, setCustom] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      setCustom(Array.isArray(stored) ? stored.filter((v) => typeof v === 'string') : []);
    } catch {
      setCustom([]);
    }
  }, [storageKey]);

  const close = () => {
    setOpen(false);
    setAdding(false);
    setDraft('');
  };

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [open]);

  const picked = (multiple ? value.split(',') : [value]).map((v) => (v || '').trim()).filter(Boolean);
  const options = Array.from(
    new Map(
      [...defaults, ...custom, ...picked]
        .map((v) => (v || '').trim())
        .filter(Boolean)
        .map((v) => [v.toLowerCase(), v] as [string, string])
    ).values()
  );
  const isPicked = (option: string) => picked.some((p) => p.toLowerCase() === option.toLowerCase());

  const choose = (option: string) => {
    if (!multiple) {
      onChange(option);
      close();
      return;
    }
    const next = isPicked(option) ? picked.filter((p) => p.toLowerCase() !== option.toLowerCase()) : [...picked, option];
    onChange(next.join(', '));
  };

  const add = () => {
    // Commas separate the names of a multiple choice.
    const v = (multiple ? draft.replace(/,/g, ' ') : draft).trim();
    if (!v) return;
    const existing = options.find((o) => o.toLowerCase() === v.toLowerCase());
    if (!existing && onAdd) onAdd(v);
    else if (!existing) {
      const next = [...custom, v];
      setCustom(next);
      localStorage.setItem(storageKey, JSON.stringify(next));
    }
    if (!multiple || !isPicked(v)) choose(existing || v);
    setDraft('');
    setAdding(false);
  };

  const row = 'w-full flex items-center gap-3 px-4 py-2 text-left text-sm text-gray-800 hover:bg-gray-100';

  return (
    <div
      ref={box}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          // Closes the list only, not a pop-up window around it.
          e.stopPropagation();
          close();
        }
      }}
    >
      <div className="relative">
        <button
          type="button"
          data-date-field
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={noun}
          onClick={() => (open ? close() : setOpen(true))}
          className={`${inputClass} !w-full flex items-center text-left ${value ? '!pr-24' : '!pr-14'}`}
        >
          <span className={`truncate ${value ? '' : 'text-gray-500'}`}>{value || placeholder}</span>
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={`Clear ${noun}`}
            title="Clear"
            className="absolute right-12 top-2 bottom-2 w-8 flex items-center justify-center text-gray-500 hover:text-gray-900"
          >
            ✕
          </button>
        )}
        <span aria-hidden className="pointer-events-none absolute right-0 top-2 bottom-2 w-11 border-l border-gray-300 flex items-center justify-center text-gray-600">
          ▾
        </span>
      </div>

      {open && (
        <div className="absolute left-0 top-full mt-1 z-40 w-full min-w-[13rem] bg-white border border-gray-200 rounded-lg shadow-lg py-1">
          <div role="listbox" aria-multiselectable={multiple} className="max-h-56 overflow-y-auto overscroll-contain">
            {options.map((o) => (
              <button key={o} type="button" role="option" aria-selected={isPicked(o)} onClick={() => choose(o)} className={`${row} ${!multiple && isPicked(o) ? 'bg-gray-100' : ''}`}>
                {multiple && (
                  <span aria-hidden className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center text-[10px] ${isPicked(o) ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-400'}`}>
                    {isPicked(o) ? '✓' : ''}
                  </span>
                )}
                {o}
              </button>
            ))}
          </div>
          <div className={options.length ? 'border-t border-gray-200 mt-1 pt-1' : ''}>
            {adding ? (
              <div className="flex items-center gap-2 px-3 py-2">
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      add();
                    }
                  }}
                  placeholder={`New ${noun}`}
                  aria-label={`New ${noun}`}
                  className="flex-1 min-w-0 px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <button type="button" onClick={add} className="shrink-0 text-sm font-semibold text-indigo-700 hover:underline">
                  Add
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setAdding(true)} className={`${row} !text-indigo-700`}>
                <span aria-hidden>⊕</span>
                Add...
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
