'use client';

import { useState } from 'react';
import { CatalogCategory, CatalogField, allFields } from './form-fields';
import { sameTitle, useStepIcons } from '@/lib/stepIcons';

export default function CustomizeFields({
  catalog,
  onSave,
  onCancel,
}: {
  catalog: CatalogCategory[];
  onSave: (keys: string[]) => Promise<void>;
  onCancel: () => void;
}) {
  const iconFor = useStepIcons();
  const [keys, setKeys] = useState<string[]>(() => allFields(catalog).filter((f) => f.on_form).map((f) => f.key));
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const term = search.trim().toLowerCase();
  const toggleOpen = (id: string) => setOpen((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  const toggle = (key: string) => setKeys((old) => (old.includes(key) ? old.filter((k) => k !== key) : [...old, key]));

  // Browse lists what is not on the form yet. A subcategory or category with nothing left to add is hidden.
  const browse = catalog
    .map((c) => ({
      ...c,
      subcategories: c.subcategories
        .map((s) => ({ ...s, fields: s.fields.filter((f) => !keys.includes(f.key) && f.label.toLowerCase().includes(term)) }))
        .filter((s) => s.fields.length),
    }))
    .filter((c) => c.subcategories.length);

  // Cancel in Selected: moves these fields back to Browse. Required fields stay on the form.
  const giveBack = (fields: CatalogField[]) => {
    const drop = new Set(fields.filter((f) => !f.locked).map((f) => f.key));
    setKeys((old) => old.filter((k) => !drop.has(k)));
  };
  const chosen = catalog
    .map((c) => ({ ...c, subcategories: c.subcategories.map((s) => ({ ...s, fields: s.fields.filter((f) => keys.includes(f.key)) })).filter((s) => s.fields.length) }))
    .filter((c) => c.subcategories.length);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave(keys);
    } catch (e: any) {
      const message = e?.response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not save the form');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8">
      <button type="button" onClick={onCancel} className="text-xs font-semibold text-gray-600 hover:underline">
        ‹ Add Employee
      </button>
      <h2 className="text-xl font-bold text-gray-900 mt-2">Customize Add Employee Form</h2>
      <p className="text-sm text-gray-600 mt-2 mb-5">Choose which fields you&apos;d like to show up on the Add Employee form. Required fields cannot be removed.</p>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

      <label className="block text-xs font-semibold text-gray-700 mb-1.5" htmlFor="field-search">
        Search Fields
      </label>
      <input
        id="field-search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Type a field name..."
        className="w-full max-w-xs px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 max-w-3xl">
        <div>
          <p className="text-xs font-semibold text-gray-700 mb-1.5">Browse Fields</p>
          <div className="h-96 overflow-y-auto border border-gray-300 rounded-xl divide-y divide-gray-200">
            {browse.map((c) => {
              const expanded = !!term || open.includes(c.id);
              return (
                <div key={c.id}>
                  <button type="button" onClick={() => toggleOpen(c.id)} aria-expanded={expanded} className="w-full flex items-center gap-2 px-4 py-3 bg-gray-50 text-sm font-semibold text-gray-900 hover:bg-gray-100">
                    <span className={`text-indigo-600 transition-transform ${expanded ? 'rotate-90' : ''}`}>›</span>
                    <span aria-hidden className="empty:hidden">{iconFor(c.name)}</span>
                    {c.name}
                  </button>
                  {expanded &&
                    c.subcategories.map((s) => (
                      <div key={s.id} className="px-6 py-3 border-t border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-semibold text-gray-900">
                            <span aria-hidden className="mr-2 empty:hidden">{sameTitle(s.name, c.name) ? '' : iconFor(s.name)}</span>
                            {s.name}
                          </p>
                          {s.fields.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setKeys((old) => [...old, ...s.fields.map((f) => f.key)])}
                              aria-label={`Add all ${s.name} fields`}
                              title="Add all"
                              className="text-indigo-600 text-lg leading-none hover:text-indigo-800"
                            >
                              →
                            </button>
                          )}
                        </div>
                        <ul className="border border-gray-200 rounded-lg divide-y divide-gray-200 bg-white">
                          {s.fields.map((f) => (
                            <li key={f.key}>
                              <button type="button" onClick={() => toggle(f.key)} className="w-full text-left px-3 py-2 text-sm text-gray-800 hover:bg-indigo-50">
                                {f.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                </div>
              );
            })}
            {!browse.length && <p className="p-4 text-sm text-gray-500">No fields match “{search}”.</p>}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-700 mb-1.5">Selected</p>
          <div className="h-96 overflow-y-auto border border-gray-300 rounded-xl p-4 space-y-4">
            {chosen.map((c) => (
              <div key={c.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">
                    <span aria-hidden className="mr-2 empty:hidden">{iconFor(c.name)}</span>
                    {c.name}
                  </p>
                  {c.subcategories.some((s) => s.fields.some((f) => !f.locked)) && (
                    <button
                      type="button"
                      onClick={() => giveBack(c.subcategories.flatMap((s) => s.fields))}
                      className="text-xs font-semibold text-gray-500 hover:text-red-600"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                {c.subcategories.map((s) => (
                  <div key={s.id}>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-gray-600">
                        <span aria-hidden className="mr-2 empty:hidden">{sameTitle(s.name, c.name) ? '' : iconFor(s.name)}</span>
                        {s.name}
                      </p>
                      {s.fields.some((f) => !f.locked) && (
                        <button type="button" onClick={() => giveBack(s.fields)} className="text-xs font-semibold text-gray-500 hover:text-red-600">
                          Cancel
                        </button>
                      )}
                    </div>
                    <ul className="border border-gray-200 rounded-lg divide-y divide-gray-200">
                      {s.fields.map((f) => (
                        <li key={f.key} className="flex items-center justify-between px-3 py-2 text-sm text-gray-800">
                          {f.label}
                          {f.locked ? (
                            <span className="text-xs text-gray-400">Required</span>
                          ) : (
                            <button type="button" onClick={() => toggle(f.key)} aria-label={`Remove ${f.label}`} className="text-gray-400 hover:text-red-600">
                              ✕
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end items-center gap-4 pt-5 mt-6 border-t border-gray-200">
        <button type="button" onClick={onCancel} className="text-sm font-semibold text-indigo-600 hover:underline">
          Cancel
        </button>
        <button type="button" disabled={saving} onClick={save} className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50">
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </div>
  );
}
