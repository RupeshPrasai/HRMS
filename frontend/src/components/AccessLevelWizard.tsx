'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { showToast } from '@/components/Toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiClient, getErrorMessage } from '@/lib/api';
import MenuAccessEditor from '@/components/MenuAccessEditor';
import { Access, LevelScope, LevelType, Menus, addLevel, levelTitle, loadLevels, updateLevel } from '@/lib/accessLevels';
import { MENU_PRESETS } from '@/lib/menuAccess';
import { sameTitle, useStepIcons } from '@/lib/stepIcons';

const ACCESS_OPTIONS: { value: Access; label: string }[] = [
  { value: 'none', label: 'No Access' },
  { value: 'view', label: 'View Only' },
  { value: 'edit', label: 'Edit' },
  { value: 'edit-approval', label: 'Edit - Approval Required' },
];

const BULK_OPTIONS: { value: Access; label: string }[] = [
  { value: 'none', label: 'No Access' },
  { value: 'view', label: 'View Only' },
];

// A field the level does not list is view only.
const DEFAULT_ACCESS: Access = 'view';

const ICON_PATHS: Record<Access, string> = {
  none: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v10H6z',
  view: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  'edit-approval': 'M4 20h4L15 9l-4-4L4 16v4zM14 6l4 4M16 17l2 2 4-4',
};

// Introduction text and the step-2 note, per level type.
const TYPE_TEXT: Record<LevelType, { intro: string; scope: string }> = {
  employee: {
    intro: 'Employee Access Levels can be configured to allow Employees to see, edit, or edit with approval their own information only.',
    scope: 'This Access Level will only be able to see their own information.',
  },
  manager: {
    intro: 'Manager Access Levels can be configured to allow Managers to see, edit, or edit with approval information for their indirect and/or direct reports.',
    scope: 'This Access Level will be able to see information for their indirect and/or direct reports.',
  },
  custom: {
    intro: 'Custom Access Levels can be configured to allow people to see and/or edit information for some or all employees.',
    scope: 'This Access Level can see and/or edit information for the employees you choose.',
  },
};

// Shape of GET /add-employee-form/catalog (the Add Employee form fields).
interface CatalogField {
  id: string;
  key: string;
  label: string;
  field_type: string;
  options: string[];
  required: boolean;
  locked: boolean;
}
interface CatalogSubcategory {
  id: string;
  name: string;
  fields: CatalogField[];
}
interface CatalogCategory {
  id: string;
  name: string;
  subcategories: CatalogSubcategory[];
}

const PARTS = [
  { id: 'menus', title: 'Menus & Submenus', text: 'Choose which pages people with this Access Level can open and change.' },
  { id: 'fields', title: 'Employee Information', text: 'Choose which employee fields people with this Access Level will see.' },
] as const;

const accessLabel = (value: Access) => ACCESS_OPTIONS.find((o) => o.value === value)?.label ?? '';

function AccessIcon({ value, className = 'h-4 w-4' }: { value: Access; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={ICON_PATHS[value]} />
    </svg>
  );
}

/**
 * Status (icon and label) followed by an always-visible icon toolbar.
 * value null means mixed (e.g. a section whose fields differ): no option is filled.
 */
function AccessControl({
  value,
  onChange,
  label,
  text,
}: {
  value: Access | null;
  onChange: (v: Access) => void;
  label: string;
  text?: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex w-56 items-center gap-2 whitespace-nowrap text-sm text-gray-800">
        {value ? (
          <AccessIcon value={value} className="h-4 w-4 shrink-0 text-gray-700" />
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-gray-700" aria-hidden>
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth={2} />
            <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
          </svg>
        )}
        {text ?? (value ? accessLabel(value) : '')}
      </span>
      <div role="radiogroup" aria-label={`${label} access`} className="flex items-center overflow-visible rounded-full border border-indigo-600 bg-white">
        {ACCESS_OPTIONS.map((o) => {
          const selected = value === o.value;
          return (
            <div key={o.value} className="group/btn relative">
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={o.label}
                onClick={() => onChange(o.value)}
                className={`flex h-8 w-9 items-center justify-center first:rounded-l-full last:rounded-r-full ${
                  selected ? 'bg-indigo-600 text-white' : 'header-text hover:bg-indigo-50'
                }`}
              >
                <AccessIcon value={o.value} />
              </button>
              <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-black px-2.5 py-1.5 text-xs font-medium text-white group-hover/btn:block group-focus-within/btn:block">
                {o.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Creates a level of the given type, or edits the saved level when levelId is given. */
export default function AccessLevelWizard({ type: newType, levelId }: { type?: LevelType; levelId?: string }) {
  const editing = levelId !== undefined;
  const [type, setType] = useState<LevelType>(newType ?? 'employee');
  const [missing, setMissing] = useState(false);
  // Saving before the level has loaded would blank it.
  const [loaded, setLoaded] = useState(!editing);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const title = levelTitle(type);
  const text = TYPE_TEXT[type];

  const [catalog, setCatalog] = useState<CatalogCategory[]>([]);
  const [loadError, setLoadError] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [activeTab, setActiveTab] = useState('');
  // Access per field key; fields not set yet use DEFAULT_ACCESS.
  const [access, setAccess] = useState<Record<string, Access>>({});
  // A new level starts with a sensible menu for its type; null = the level does not control the menus.
  const [menus, setMenus] = useState<Menus | null>(editing ? null : MENU_PRESETS[newType ?? 'employee']);
  const [scope, setScope] = useState<LevelScope | null>(editing ? null : 'own');
  const [part, setPart] = useState<'menus' | 'fields'>('menus');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (levelId === undefined) return;
    loadLevels()
      .then((levels) => {
        const level = levels.find((l) => l.id === levelId);
        if (!level) return setMissing(true);
        setType(level.type);
        setName(level.name);
        setDescription(level.description);
        setAccess(level.access);
        setMenus(level.menus);
        setScope(level.scope);
        setLoaded(true);
      })
      .catch((err) => setLoadError(getErrorMessage(err, 'Failed to load the access level')));
  }, [levelId]);

  useEffect(() => {
    apiClient
      .getAddEmployeeFormCatalog()
      .then((r) => {
        const cats = r.data as CatalogCategory[];
        setCatalog(cats);
        setActiveTab(cats[0]?.name ?? '');
      })
      .catch((err) => setLoadError(getErrorMessage(err, 'Failed to load the employee form fields')));
  }, []);

  const tab = useMemo(() => catalog.find((c) => c.name === activeTab), [catalog, activeTab]);
  const iconFor = useStepIcons();
  const tabFields = useMemo(() => (tab ? tab.subcategories.flatMap((s) => s.fields) : []), [tab]);

  const getAccess = (key: string) => access[key] ?? DEFAULT_ACCESS;
  const setFieldAccess = (key: string, value: Access) => setAccess((prev) => ({ ...prev, [key]: value }));
  const setAllInTab = (value: Access) =>
    setAccess((prev) => {
      const next = { ...prev };
      tabFields.forEach((f) => (next[f.key] = value));
      return next;
    });

  // A section shows its one shared value, or null when its fields differ.
  const sectionValue = (sub: CatalogSubcategory): Access | null => {
    const values = new Set(sub.fields.map((f) => getAccess(f.key)));
    if (values.size !== 1) return null;
    return [...values][0];
  };
  const setSectionAccess = (sub: CatalogSubcategory, value: Access) =>
    setAccess((prev) => {
      const next = { ...prev };
      sub.fields.forEach((f) => (next[f.key] = value));
      return next;
    });

  const back = () =>
    router.push(editing ? `/settings/access-level?level=${levelId}` : '/settings/access-level');

  const save = async () => {
    const saved: Record<string, Access> = {};
    Object.entries(access).forEach(([key, value]) => {
      if (value !== DEFAULT_ACCESS) saved[key] = value;
    });
    const values = { name: name.trim(), description: description.trim(), access: saved, menus, scope: type === 'custom' ? scope : null };
    let id = levelId;
    setSaving(true);
    setLoadError('');
    try {
      if (id === undefined) id = await addLevel({ type, ...values });
      else await updateLevel(id, values);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not save the access level'));
      setSaving(false);
      return;
    }
    showToast(`Access level "${values.name}" ${editing ? 'updated' : 'created'}`, 'success');
    // Open the level's own page.
    router.push(`/settings/access-level?level=${id}`);
  };

  if (missing) {
    return (
      <div className="space-y-3 text-sm text-gray-600">
        <p>This access level no longer exists.</p>
        <Link href="/settings/access-level" className="header-text hover:underline">
          Back to Access Levels
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/settings/access-level" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <span>‹</span> Access Levels
      </Link>

      <h1 className="text-3xl font-bold header-text">{editing ? 'Edit' : 'New'} {title}</h1>

      {/* Step indicator */}
      {!editing && (
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <div className="flex items-center gap-2">
            {(['Basic Info', 'What this Access Level Can See'] as const).map((label, i) => {
              const current = step === i + 1;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => (i === 0 || name.trim()) && setStep(i === 0 ? 1 : 2)}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 font-semibold ${current ? 'bg-gray-100 header-text' : 'text-gray-700'}`}
                >
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${current ? 'bg-indigo-600 text-white' : 'border border-gray-700'}`}>
                    {i + 1}
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loadError && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{loadError}</div>}

      {(editing || step === 1) && (
        <div className="rounded-xl bg-white p-6 shadow-sm">
          {!editing && <p className="border-b border-gray-200 pb-4 text-sm text-gray-600">{text.intro}</p>}

          <div className="mt-5 space-y-5">
            <div>
              <label htmlFor="access-name" className="mb-1 block text-sm font-medium text-gray-900">
                Access Level Name<span className="text-red-600">*</span>
              </label>
              <input
                id="access-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-80 rounded-lg border border-indigo-600 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label htmlFor="access-description" className="mb-1 block text-sm font-medium text-gray-900">
                Description
              </label>
              <textarea
                id="access-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-96 rounded-lg border border-gray-400 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>
        </div>
      )}

      {(editing || step === 2) && (
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold header-text">What Can People with this Access Level See?</h2>

          <div role="tablist" className="mt-4 grid grid-cols-2 gap-3">
            {PARTS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={part === p.id}
                onClick={() => setPart(p.id)}
                className={`rounded-lg p-3 text-left ${part === p.id ? 'border-b-2 border-indigo-600 bg-white' : 'bg-gray-50 hover:bg-gray-100'}`}
              >
                <span className="block font-semibold text-gray-900">{p.title}</span>
                <span className="block text-sm text-gray-500">{p.text}</span>
              </button>
            ))}
          </div>

          {part === 'menus' && loaded && (
            <MenuAccessEditor type={type} scopeText={text.scope} menus={menus} onMenus={setMenus} scope={scope} onScope={setScope} />
          )}

          {part === 'fields' && (
          <>
          <p className="mt-4 text-sm text-gray-600">{text.scope}</p>

          {/* Tabs = catalog categories */}
          <div className="mt-4 flex flex-wrap gap-1 border-b border-gray-200 text-sm">
            {catalog.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveTab(c.name)}
                className={`px-3 py-2 ${activeTab === c.name ? 'border-b-2 border-indigo-600 font-semibold header-text' : 'text-gray-600 hover:text-gray-900'}`}
              >
                <span aria-hidden className="mr-2 empty:hidden">{iconFor(c.name)}</span>
                {c.name}
              </button>
            ))}
          </div>

          {tab && (
            <>
              <div className="mt-4 flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold header-text">
                    <span aria-hidden className="mr-2 empty:hidden">{iconFor(tab.name)}</span>
                    {tab.name}
                  </h3>
                  <p className="text-xs text-gray-500">Set all fields to No Access to hide the {tab.name} tab.</p>
                </div>
                {tabFields.length > 0 && (
                  <select
                    aria-label={`Set all ${tab.name} fields`}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) setAllInTab(e.target.value as Access);
                      e.target.value = '';
                    }}
                    className="rounded border border-gray-300 px-2 py-1 text-sm header-text"
                  >
                    <option value="">-Select-</option>
                    {BULK_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="mt-3 divide-y divide-gray-200 border-t border-gray-200">
                {tab.subcategories.length === 0 && (
                  <div className="py-8 text-center text-sm text-gray-500">No fields are set up for this tab yet.</div>
                )}

                {tab.subcategories.map((sub) => {
                  const key = `${tab.name}:${sub.name}`;
                  const isOpen = !!expanded[key];
                  return (
                    <div key={sub.id}>
                      <div className="flex w-full items-center justify-between py-3">
                        <button
                          type="button"
                          onClick={() => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))}
                          className="text-left font-medium header-text"
                        >
                          <span className="mr-1 inline-block w-3 text-xs">{isOpen ? '▾' : '▸'}</span>
                          <span aria-hidden className="mr-2 empty:hidden">{sameTitle(sub.name, tab.name) ? '' : iconFor(sub.name)}</span>
                          {sub.name}
                          {!isOpen && (
                            <span className="ml-4 block text-xs font-normal text-gray-500">{sub.fields.map((f) => f.label).join(', ')}</span>
                          )}
                        </button>
                        {sub.fields.length > 0 && (
                          <AccessControl
                            label={sub.name}
                            value={sectionValue(sub)}
                            text={sectionValue(sub) === null ? 'Access Varies' : undefined}
                            onChange={(v) => setSectionAccess(sub, v)}
                          />
                        )}
                      </div>

                      {isOpen && (
                        <div className="mb-3 ml-4 divide-y divide-gray-100">
                          {sub.fields.map((field) => (
                            <div key={field.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
                              <span className="text-sm font-semibold text-gray-900">
                                {field.label}
                                {field.required && <span className="text-red-600">*</span>}
                              </span>
                              <AccessControl
                                label={field.label}
                                value={getAccess(field.key)}
                                onChange={(v) => setFieldAccess(field.key, v)}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
          </>
          )}
        </div>
      )}

      {/* Footer actions */}
      <div className={`flex justify-end gap-3 pt-2 ${editing ? 'sticky bottom-0 z-40 border-t border-gray-200 bg-gray-50 py-3' : ''}`}>
        <button type="button" onClick={back} className="px-4 py-2 text-sm font-medium header-text hover:underline">
          Cancel
        </button>
        {editing ? (
          <button
            type="button"
            disabled={!name.trim() || !loaded || saving}
            onClick={save}
            className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Save Access Level
          </button>
        ) : step === 1 ? (
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => setStep(2)}
            className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Next Step
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-full border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
            >
              Previous Step
            </button>
            <button type="button" onClick={save} disabled={saving} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              Save &amp; Finish
            </button>
          </>
        )}
      </div>
    </div>
  );
}
