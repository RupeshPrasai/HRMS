'use client';

import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { iconOptions, resetStepIcons, resetIcon as resetOne, setIcons, setStepIcon, useChosenIcons } from '@/lib/stepIcons';
import { MAIN_MENU_ITEMS, MenuItem, SETTINGS_MENU_ITEMS } from '@/lib/menuIcons';
import type { CatalogCategory } from '@/app/hr/people/employees/new/form-fields';

export default function StepIconsPage() {
  const chosen = useChosenIcons();
  const [rows, setRows] = useState<{ title: string; sub?: boolean }[]>([]);
  const [error, setError] = useState('');
  // One group is open at a time; headings inside it can be folded too.
  const [openGroup, setOpenGroup] = useState('Left menu');
  const [closed, setClosed] = useState<string[]>([]);
  const toggle = (key: string) => setClosed((old) => (old.includes(key) ? old.filter((k) => k !== key) : [...old, key]));

  // Each step of the employee form with its subcategories. A name used twice has one icon, so it is listed once.
  useEffect(() => {
    apiClient
      .getAddEmployeeFormCatalog()
      .then((r) => {
        // Subsections that are not in the catalog, by the step they appear in.
        const fixed: Record<string, string[]> = {
          Personal: ['Education', 'Visa Information', 'Drivers License Details'],
          Job: ['Employment History'],
          Emergency: ['Other Emergency Contacts'],
          'System Access': ['Employee Self-Service Permissions', 'Account Activation'],
        };
        const steps = [
          ...(r.data as CatalogCategory[]).map((c) => ({ title: c.name, subs: c.subcategories.map((x) => x.name) })),
          { title: 'Documents', subs: [] as string[] },
          { title: 'System Access', subs: [] as string[] },
        ];
        const all = steps.flatMap((step) => [{ title: step.title, sub: false }, ...[...step.subs, ...(fixed[step.title] || [])].map((title) => ({ title, sub: true }))]);
        const names = all.map((x) => x.title.toLowerCase());
        setRows(all.filter((x, i) => names.indexOf(x.title.toLowerCase()) === i));
      })
      .catch((e) => setError(getErrorMessage(e, 'Failed to load the steps')));
  }, []);

  const groups: { heading: string; items: MenuItem[]; drawing?: boolean }[] = [
    { heading: 'Left menu', items: MAIN_MENU_ITEMS, drawing: true },
    { heading: 'Setup and Settings menus', items: SETTINGS_MENU_ITEMS },
    { heading: 'Employee record', items: rows.map(({ title, sub }) => ({ key: title, label: title, icons: iconOptions(title), sub })) },
  ];
  const removeAll = () => setIcons(groups.flatMap((g) => g.items.map((i): [string, string] => [i.key, ''])));

  const choice = (selected: boolean) =>
    `h-10 min-w-10 px-2 rounded-xl border-2 flex items-center justify-center transition ${
      selected ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
    }`;

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900">Icons</h1>
      <p className="text-sm text-gray-600 mt-1 mb-4">
        Choose an icon for each menu and each part of the employee record, or None to show only the name. It is saved on this browser.
      </p>
      <div className="flex gap-2 mb-6">
        <button type="button" onClick={removeAll} className="px-4 py-2 rounded-full border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Remove all icons
        </button>
        <button type="button" onClick={resetStepIcons} className="px-4 py-2 rounded-full border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Reset to default
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

      {groups.map(({ heading, items, drawing }) => {
        const open = openGroup === heading;
        let parent = '';
        return (
        <section key={heading} className="mb-3 bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <h2>
            <button type="button" onClick={() => setOpenGroup(open ? '' : heading)} aria-expanded={open} className="w-full flex items-center justify-between px-4 py-3 text-base font-semibold text-gray-900 hover:bg-gray-50">
              {heading}
              <span aria-hidden className={`text-gray-500 transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
            </button>
          </h2>
          {open && (
          <div className="border-t border-gray-200 divide-y divide-gray-100">
            {items.map(({ key, label, icons, sub }, i) => {
              if (!sub) parent = key;
              else if (closed.includes(parent)) return null;
              const hasSubs = !sub && !!items[i + 1]?.sub;
              // The left menu starts with its line drawing; everything else with its first emoji.
              const current = chosen(key) ?? (drawing ? undefined : icons[0]);
              return (
                <div key={key} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${sub ? 'pl-16' : ''}`}>
                  <span className={`flex items-center text-sm text-gray-800 ${sub ? '' : 'font-semibold'}`}>
                    {!sub &&
                      (hasSubs ? (
                        <button type="button" onClick={() => toggle(key)} aria-expanded={!closed.includes(key)} aria-label={`Show or hide items under ${label}`} className="w-6 text-gray-500">
                          <span aria-hidden className={`inline-block transition-transform ${closed.includes(key) ? '' : 'rotate-90'}`}>›</span>
                        </button>
                      ) : (
                        <span className="w-6" />
                      ))}
                    <span className="mr-2 text-lg empty:hidden">{current}</span>
                    {label}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {drawing && (
                      <button type="button" onClick={() => resetOne(key)} aria-pressed={current === undefined} className={`${choice(current === undefined)} text-xs text-gray-700`}>
                        Default
                      </button>
                    )}
                    {icons.map((icon) => (
                      <button key={icon} type="button" onClick={() => setStepIcon(key, icon)} aria-label={`${label} icon ${icon}`} aria-pressed={current === icon} className={`${choice(current === icon)} text-lg`}>
                        {icon}
                      </button>
                    ))}
                    <button type="button" onClick={() => setStepIcon(key, '')} aria-pressed={current === ''} className={`${choice(current === '')} text-xs text-gray-700`}>
                      None
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </section>
        );
      })}
    </div>
  );
}
