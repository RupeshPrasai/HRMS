'use client';

import type { LevelScope, LevelType, MenuAccess, Menus } from '@/lib/accessLevels';
import { isEditable, MENU_GROUPS, MENU_PRESETS, MenuEntry, MenuGroup } from '@/lib/menuAccess';
import { useMenuIcons } from '@/lib/menuIcons';

const LABELS: Record<MenuAccess, string> = { none: 'None', view: 'View', edit: 'Edit' };

const SCOPES: { value: LevelScope | null; title: string; text: string }[] = [
  { value: 'own', title: 'Own record', text: 'Only themselves' },
  { value: 'reports', title: 'Reporting line', text: 'Everyone who reports to them' },
  { value: 'company', title: 'Whole company', text: 'Every employee of their company' },
  { value: null, title: 'By role', text: 'Follows their user role' },
];

function Pills({ label, value, options, onChange }: { label: string; value: MenuAccess | null; options: MenuAccess[]; onChange: (v: MenuAccess) => void }) {
  return (
    <div role="radiogroup" aria-label={`${label} access`} className="flex gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={`w-16 rounded-lg border py-1.5 text-sm font-medium ${
            value === o ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-600'
          }`}
        >
          {LABELS[o]}
        </button>
      ))}
    </div>
  );
}

const optionsFor = (href: string): MenuAccess[] => (isEditable(href) ? ['none', 'view', 'edit'] : ['none', 'view']);

/** Menu and submenu access of one level, with a preview of the menu its people will get. */
export default function MenuAccessEditor({
  type,
  scopeText,
  menus,
  onMenus,
  scope,
  onScope,
}: {
  type: LevelType;
  scopeText: string;
  menus: Menus | null;
  onMenus: (menus: Menus | null) => void;
  scope: LevelScope | null;
  onScope: (scope: LevelScope | null) => void;
}) {
  const menuIcon = useMenuIcons();
  const valueOf = (e: MenuEntry): MenuAccess => menus?.[e.href] ?? 'none';

  // "Edit" on a whole group gives View to the pages that have nothing to edit.
  const setAll = (entries: MenuEntry[], value: MenuAccess) =>
    onMenus({ ...menus, ...Object.fromEntries(entries.map((e) => [e.href, value === 'edit' && !isEditable(e.href) ? 'view' : value])) });

  const groupValue = (g: MenuGroup): MenuAccess | null => {
    const values = g.entries.map(valueOf);
    if (values.every((v) => v === 'none')) return 'none';
    if (values.every((v) => v === 'view')) return 'view';
    return g.entries.every((e) => valueOf(e) === (isEditable(e.href) ? 'edit' : 'view')) ? 'edit' : null;
  };

  const shown = MENU_GROUPS.map((g) => ({ ...g, entries: g.entries.filter((e) => valueOf(e) !== 'none') })).filter((g) => g.entries.length);

  return (
    <div className="mt-5 space-y-5">
      {type === 'custom' ? (
        <div>
          <h3 className="font-semibold text-gray-900">Whose records?</h3>
          <div role="radiogroup" aria-label="Whose records" className="mt-2 flex flex-wrap gap-2">
            {SCOPES.map((s) => (
              <button
                key={s.title}
                type="button"
                role="radio"
                aria-checked={scope === s.value}
                onClick={() => onScope(s.value)}
                className={`rounded-lg border px-4 py-2 text-left ${scope === s.value ? 'border-indigo-600 bg-indigo-50' : 'border-gray-300 bg-white hover:border-indigo-600'}`}
              >
                <span className="block text-sm font-semibold text-gray-900">{s.title}</span>
                <span className="block text-xs text-gray-500">{s.text}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-600">{scopeText}</p>
      )}

      {menus === null ? (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center">
          <p className="font-semibold text-gray-900">This Access Level does not control the menus yet</p>
          <p className="mt-1 text-sm text-gray-600">People in it see whatever their user role allows. Nothing changes until you set the menus up and save.</p>
          <button
            type="button"
            onClick={() => onMenus(MENU_PRESETS[type])}
            className="mt-4 rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Set up menus
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            <b>None</b> hides the page and blocks it. <b>View</b> opens it. <b>Edit</b> also allows adding, changing and deleting. Administrators always see everything.
          </p>
          <div className="flex items-start gap-6">
            <aside aria-label="Menu preview" className="sticky top-4 hidden w-56 shrink-0 rounded-xl bg-gray-100 p-4 lg:block">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Menu preview</h3>
              {shown.length === 0 && <p className="mt-3 text-sm text-gray-500">Only the home page.</p>}
              {shown.map((g) => (
                <div key={g.title} className="mt-3">
                  <div className="text-sm font-semibold text-gray-900">{g.title}</div>
                  {g.entries.map((e) => (
                    <div key={e.href} className="py-0.5 pl-4 text-sm text-gray-700">{e.label}</div>
                  ))}
                </div>
              ))}
            </aside>

            <div className="min-w-0 flex-1 space-y-4">
              {MENU_GROUPS.map((g) => (
                <section key={g.title} className="rounded-xl border border-gray-200">
                  <div className="flex items-center justify-between gap-4 rounded-t-xl bg-gray-50 px-4 py-3">
                    <h3 className="font-semibold header-text">
                      {g.icon && <span aria-hidden className="mr-2 empty:hidden">{menuIcon(g.icon)}</span>}
                      {g.title}
                    </h3>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">{groupValue(g) === null ? 'Varies' : 'All'}</span>
                      <Pills
                        label={`All of ${g.title}`}
                        value={groupValue(g)}
                        options={g.entries.some((e) => isEditable(e.href)) ? ['none', 'view', 'edit'] : ['none', 'view']}
                        onChange={(v) => setAll(g.entries, v)}
                      />
                    </div>
                  </div>
                  <div className="divide-y divide-gray-100 px-4">
                    {g.entries.map((e) => (
                      <div key={e.href} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{e.label}</div>
                          <div className="text-xs text-gray-500">{g.title} › {e.label}</div>
                          {e.href === '/settings/users' && valueOf(e) === 'edit' && (
                            <div className="text-xs text-amber-700">They can create logins and change other people&apos;s roles, except Admin.</div>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={`text-xs ${valueOf(e) === 'none' ? 'text-gray-500' : 'text-green-700'}`}>{valueOf(e) === 'none' ? 'Menu hidden' : 'Menu shown'}</span>
                          <div className="w-52">
                            <Pills label={e.label} value={valueOf(e)} options={optionsFor(e.href)} onChange={(v) => setAll([e], v)} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
              <button type="button" onClick={() => onMenus(null)} className="text-sm text-gray-600 underline hover:text-gray-900">
                Stop controlling menus with this level
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
