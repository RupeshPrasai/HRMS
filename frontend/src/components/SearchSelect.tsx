'use client';

import { useState } from 'react';

export interface Option { id: string; label: string; disabled?: boolean }
/** Options under a heading; leave the title out for a plain list. */
export interface OptionGroup { title?: string; empty?: string; options: Option[] }

/** A dropdown with a search box. */
export default function SearchSelect({ name, groups, value, display, disabled, autoFocus, onChange }: {
  name: string; groups: OptionGroup[]; value: string; display: string; disabled?: boolean; autoFocus?: boolean; onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const q = query.trim().toLowerCase();
  const shown = groups.map((g) => ({ ...g, options: g.options.filter((o) => o.label.toLowerCase().includes(q)) }))
    // While searching, headings without a match are hidden.
    .filter((g) => !q || g.options.length);
  const pickable = shown.flatMap((g) => g.options).filter((o) => !o.disabled);
  const current = pickable[Math.min(active, pickable.length - 1)];

  const toggle = () => { setOpen(!open); setQuery(''); setActive(0); };
  const pick = (id: string) => { onChange(id); setOpen(false); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    const typing = (e.target as HTMLElement).tagName === 'INPUT';
    if (e.key === 'Escape') {
      e.stopPropagation(); // close the list, not the whole pop-up
      setOpen(false);
    } else if (typing && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive(Math.max(0, Math.min(pickable.length - 1, active + step)));
    } else if (typing && e.key === 'Enter') {
      e.preventDefault(); // otherwise Enter would submit the form
      if (current) pick(current.id);
    }
  };

  return (
    <div onKeyDown={onKeyDown} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false); }}>
      {/* data-date-field gives the button the same text box style as the fields. */}
      <button type="button" data-date-field disabled={disabled} autoFocus={autoFocus} aria-expanded={open} aria-label={`${name}: ${display}`}
        onClick={toggle}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 border border-gray-400 bg-white rounded-lg text-sm text-gray-900 text-left outline-none focus:ring-2 focus:ring-indigo-600 disabled:opacity-60">
        <span className="truncate">{display}</span>
        <span aria-hidden className="text-gray-500">▾</span>
      </button>

      {open && !disabled && (
        // In the flow rather than floating, so the pop-up scrolls to it instead of cutting it off.
        <div ref={(el) => el?.scrollIntoView({ block: 'nearest' })}
          // Keeps the list open when a heading or the scrollbar is clicked.
          onMouseDown={(e) => { if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault(); }}
          className="mt-1 bg-white border border-gray-200 rounded-xl shadow-lg">
          <div className="p-2 border-b border-gray-100">
            <input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              placeholder="Search..." aria-label={`Search ${name}`}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-600" />
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {!shown.some((g) => g.options.length) && !!q && <p className="px-4 py-2 text-sm text-gray-500">No matches</p>}
            {shown.map((g, i) => (
              <div key={g.title ?? i} className="border-t first:border-t-0 border-gray-100 py-1">
                {g.title && <p className="px-4 py-2 text-xs font-bold uppercase tracking-wide text-gray-900">{g.title}</p>}
                {!g.options.length && g.empty && <p className="pl-8 pr-4 py-1 text-xs italic text-gray-400">{g.empty}</p>}
                {g.options.map((o) => (
                  <button key={o.id} type="button" disabled={o.disabled} aria-pressed={o.id === value} onClick={() => pick(o.id)}
                    ref={o.id === current?.id ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                    className={`w-full flex items-center justify-between gap-2 py-2 pr-4 text-sm text-left text-gray-900 hover:bg-gray-100 disabled:text-gray-400 disabled:hover:bg-transparent ${g.title ? 'pl-8' : 'pl-4'} ${o.id === current?.id ? 'bg-gray-100' : ''}`}>
                    <span className="truncate">
                      {g.title && <span aria-hidden className="text-gray-300 mr-2">↳</span>}
                      {o.label}
                    </span>
                    {o.id === value && <span aria-hidden className="text-indigo-600">✓</span>}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
