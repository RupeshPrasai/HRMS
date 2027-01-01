'use client';

import { FormEvent, ReactNode, useEffect, useState } from 'react';
import CategoryGlyph from '@/components/CategoryGlyph';
import { loadLevels } from '@/lib/accessLevels';
import { CategoryIcon, CategorySettings } from '@/lib/timeOff';

const ICONS: Record<CategoryIcon, string> = { calendar: 'Calendar', palm: 'Holiday', briefcase: 'Briefcase', medical: 'Medical' };

const COLORS: Record<string, string> = {
  Green: '#166534',
  Blue: '#2563eb',
  Purple: '#7c3aed',
  Red: '#dc2626',
  Orange: '#ea580c',
  Teal: '#0f766e',
  Pink: '#be185d',
  Gray: '#475569',
};

const field = 'rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';

/** Round button that opens a short list of choices. */
function Picker({ label, current, children }: { label: string; current: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        e.stopPropagation();
        setOpen(false);
      }}
    >
      <span className="mb-1 block text-xs text-gray-900">{label}</span>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={(e) => {
          e.currentTarget.focus();
          setOpen((o) => !o);
        }}
        className="flex items-center gap-2 rounded-full border border-gray-400 bg-white px-3 py-1.5 text-gray-900 hover:bg-gray-50"
      >
        {current}
        <span className="text-xs">▾</span>
      </button>
      {open && <div className="absolute bottom-full left-0 z-10 mb-1 w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">{children(() => setOpen(false))}</div>}
    </div>
  );
}

/** Slides its content open and closed. Closed content cannot be seen or tabbed to. */
const Slide = ({ open, children }: { open: boolean; children: ReactNode }) => (
  <div className={`grid transition-all duration-300 ease-in-out motion-reduce:transition-none ${open ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'}`}>
    <div className="min-h-0 overflow-hidden p-0.5">{children}</div>
  </div>
);

/** "3 Selected" box with a tick list of access levels. The list pushes the form down so it is never cut off. */
function LevelSelect({ levels, selected, onChange }: { levels: { id: string; name: string }[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="w-60"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        e.stopPropagation();
        setOpen(false);
      }}
    >
      <span className="mb-1 block text-xs text-gray-900">Choose which access level(s) can see it...</span>
      <div className="flex items-center rounded-lg border border-gray-400 bg-white text-sm focus-within:border-indigo-600 focus-within:ring-1 focus-within:ring-indigo-600">
        <button
          type="button"
          aria-label="Choose access levels"
          aria-expanded={open}
          onClick={(e) => {
            e.currentTarget.focus();
            setOpen((o) => !o);
          }}
          className="flex-1 px-3 py-2 text-left text-gray-900 focus:outline-none"
        >
          {selected.length ? `${selected.length} Selected` : '-Select-'}
        </button>
        {selected.length > 0 && (
          <button type="button" aria-label="Clear access levels" onClick={() => onChange([])} className="px-2 text-gray-600 hover:text-gray-900">
            ✕
          </button>
        )}
        <span className="border-l border-gray-300 px-3 text-xs text-gray-600" aria-hidden>
          ▾
        </span>
      </div>
      <Slide open={open}>
        {/* preventDefault keeps focus on the box, so ticking does not close the list. */}
        <ul onMouseDown={(e) => e.preventDefault()} className="max-h-44 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow">
          {levels.length === 0 && <li className="px-3 py-2 text-xs text-gray-500">There are no access levels yet. Add one under Access Level.</li>}
          {levels.map((level) => (
            <li key={level.id}>
              <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-gray-900 hover:bg-gray-100">
                <input
                  type="checkbox"
                  checked={selected.includes(level.id)}
                  onClick={(e) => e.currentTarget.focus()}
                  onChange={(e) => onChange(e.target.checked ? [...selected, level.id] : selected.filter((id) => id !== level.id))}
                  className="h-4 w-4 accent-indigo-600"
                />
                {level.name}
              </label>
            </li>
          ))}
        </ul>
      </Slide>
    </div>
  );
}

const Dot = ({ color }: { color: string }) => <span className="h-4 w-4 rounded-full" style={{ backgroundColor: color }} />;

const option = (selected: boolean) => `flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-gray-900 ${selected ? 'bg-gray-100' : 'hover:bg-gray-50'}`;

export default function CategoryDialog({ onClose, onSave }: { onClose: () => void; onSave: (settings: CategorySettings) => void }) {
  const [name, setName] = useState('');
  const [visible, setVisible] = useState(false);
  const [audience, setAudience] = useState<'everyone' | 'levels'>('everyone');
  const [levelIds, setLevelIds] = useState<string[]>([]);
  const [icon, setIcon] = useState<CategoryIcon>('calendar');
  const [color, setColor] = useState(COLORS.Green);
  const [paid, setPaid] = useState(true);
  const [unit, setUnit] = useState<CategorySettings['unit']>('hours');
  const [error, setError] = useState('');
  const [levels, setLevels] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    loadLevels().then(setLevels).catch(() => setLevels([]));
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter a category name.');
    if (visible && audience === 'levels' && !levelIds.length) return setError('Choose at least one access level.');
    onSave({ name: name.trim(), icon, color, paid, unit, visibility: !visible ? 'hidden' : audience, level_ids: visible && audience === 'levels' ? levelIds : [] });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label="Add Time Off Category" className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-5 py-4">
          <h3 className="header-text text-xl font-bold">Add Time Off Category</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-gray-100">
            ✕
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5">
          <div>
            <label className="block text-xs text-gray-900">
              <span className="mb-1 block">Category Name*</span>
              <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} className={`${field} w-56`} />
            </label>
            <p className="mt-2 text-xs text-gray-600">People will see this name when requesting time off for the policies in this Category.</p>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm text-gray-900">
              <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
              Make this Category name publicly visible on the calendar
            </label>
            <Slide open={visible}>
              <fieldset className="ml-6 space-y-2 pt-3">
                <legend className="sr-only">Who can see it</legend>
                <p className="text-xs text-gray-900" aria-hidden>
                  Allow it to be seen by...
                </p>
                {(
                  [
                    ['everyone', 'Everyone'],
                    ['levels', 'Only certain access levels'],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2 text-sm text-gray-900">
                    <input type="radio" name="audience" checked={audience === value} onChange={() => setAudience(value)} className="h-4 w-4 accent-indigo-600" />
                    {label}
                  </label>
                ))}
                <Slide open={audience === 'levels'}>
                  <div className="ml-6">
                    <LevelSelect levels={levels} selected={levelIds} onChange={setLevelIds} />
                  </div>
                </Slide>
              </fieldset>
            </Slide>
          </div>

          <div className="flex gap-4 border-b border-gray-200 pb-5">
            <Picker label="Icon" current={<CategoryGlyph name={icon} />}>
              {(close) =>
                (Object.keys(ICONS) as CategoryIcon[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setIcon(key);
                      close();
                    }}
                    className={option(key === icon)}
                  >
                    <CategoryGlyph name={key} />
                    {ICONS[key]}
                  </button>
                ))
              }
            </Picker>
            <Picker label="Calendar Color" current={<Dot color={color} />}>
              {(close) => (
                <div className="grid grid-cols-4 gap-2 px-3 py-2">
                  {Object.entries(COLORS).map(([label, value]) => (
                    <button
                      key={value}
                      type="button"
                      aria-label={label}
                      aria-pressed={value === color}
                      title={label}
                      onClick={() => {
                        setColor(value);
                        close();
                      }}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${value === color ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
                    >
                      <Dot color={value} />
                    </button>
                  ))}
                </div>
              )}
            </Picker>
          </div>

          <div>
            <span className="mb-1 block text-xs text-gray-900">Policies in this Category are...</span>
            <div role="radiogroup" aria-label="Paid or unpaid" className="inline-flex rounded-lg border border-gray-400 p-0.5">
              {[true, false].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  role="radio"
                  aria-checked={paid === value}
                  onClick={() => setPaid(value)}
                  className={`rounded-md px-3 py-1.5 text-sm ${paid === value ? 'bg-indigo-600 font-semibold text-white' : 'text-gray-700 hover:bg-gray-100'}`}
                >
                  {value ? 'Paid' : 'Unpaid'}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs text-gray-900">
            <span className="mb-1 block">Track time in...</span>
            <select value={unit} onChange={(e) => setUnit(e.target.value as CategorySettings['unit'])} className={`${field} w-28`}>
              <option value="hours">Hours</option>
              <option value="days">Days</option>
            </select>
          </label>
        </div>

        <div className="flex items-center justify-end gap-4 border-t border-gray-200 bg-gray-50 px-5 py-4">
          {error && (
            <p role="alert" className="mr-auto text-sm text-red-700">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">
            Cancel
          </button>
          <button type="submit" className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
