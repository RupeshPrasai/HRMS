'use client';

import { FormEvent, useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import EmployeeFilterSelect from '@/components/EmployeeFilterSelect';
import AddEmployeesModal, { EmployeeRow, FILTERS, fullName } from '@/components/AddEmployeesModal';
import { HoursGroup, WEEK_DAYS, loadHours, newHoursGroup, newId, saveHours } from '@/lib/timeOff';

const field = 'w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';
const outline = 'rounded-full border border-indigo-600 bg-white px-4 py-1.5 text-sm font-medium text-gray-900 hover:bg-indigo-50';

/** Time Off > settings > Default Hours Per Day. Nothing is kept until Save. */
export default function DefaultHours({ employees, onClose }: { employees: EmployeeRow[]; onClose: () => void }) {
  const [groups, setGroups] = useState<HoursGroup[]>(loadHours);
  // Id of the group employees are being added to.
  const [pickerId, setPickerId] = useState('');
  // Id of the group whose employee names are listed.
  const [listedId, setListedId] = useState('');
  const [error, setError] = useState('');
  // The group waiting for its delete to be confirmed.
  const [deleting, setDeleting] = useState<HoursGroup | null>(null);

  // Which group each employee falls in. Being picked by name beats matching a filter;
  // between two filters the older group wins. Anyone left over is in the first group.
  const groupOf: Record<string, string> = {};
  groups.slice(1).forEach((g) => g.member_ids.forEach((id) => (groupOf[id] = g.id)));
  groups.slice(1).forEach((g) => {
    const filters = g.filters ?? [];
    if (!filters.length) return;
    employees.forEach((e) => {
      const matches = filters.every((f) => f.values.includes(FILTERS.find((x) => x.label === f.category)?.get(e) ?? ''));
      if (!groupOf[e.id] && matches) groupOf[e.id] = g.id;
    });
  });
  const membersOf = (group: HoursGroup, index: number) =>
    employees.filter((e) => (index === 0 ? !groupOf[e.id] : groupOf[e.id] === group.id));

  const change = (id: string, changes: Partial<HoursGroup>) =>
    setGroups((list) => list.map((g) => (g.id === id ? { ...g, ...changes } : g)));

  // An employee has one set of default hours: picking them here takes them out of their old group.
  const chooseMembers = (ids: string[]) => {
    setGroups((list) =>
      list.map((g) => {
        const others = g.member_ids.filter((id) => !ids.includes(id));
        return g.id === pickerId ? { ...g, member_ids: ids } : { ...g, member_ids: others };
      }),
    );
    setPickerId('');
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    const unset = groups.slice(1).find((g) => !g.filters?.length && g.member_ids.length === 0);
    if (unset) {
      setError(`Choose which employees "${unset.name}" is for.`);
      return;
    }
    saveHours(groups);
    onClose();
  };

  const picking = groups.find((g) => g.id === pickerId);

  return (
    <div className="space-y-4">
      <button type="button" onClick={onClose} className="text-sm text-gray-700 hover:underline">
        ‹ Time Off
      </button>
      <h1 className="header-text text-3xl font-bold">Default Hours Per Day</h1>

      <form onSubmit={save} className="space-y-4">
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="header-text font-semibold">Set default work hours for your employees</h2>
              <p className="text-xs text-gray-600">Employees&apos; time-off requests will be auto-filled with these default hours.</p>
            </div>
            <button type="button" onClick={() => setGroups((list) => [...list, newHoursGroup(newId(), `Group ${list.length + 1}`)])} className={outline}>
              ⊕ Add New Group
            </button>
          </div>

          {/* Added groups first, newest on top; the catch-all group stays last. */}
          {[...groups.slice(1).reverse(), groups[0]].map((group) => {
            const index = groups.indexOf(group);
            const members = membersOf(group, index);
            const count = `${members.length} ${members.length === 1 ? 'employee' : 'employees'}`;
            const filters = group.filters ?? [];
            const used = filters.map((f) => f.category);
            const picked = group.member_ids.length;
            const chosenAny = filters.length > 0 || picked > 0;
            // Ticks or unticks one value; a category with nothing ticked is dropped.
            const toggleValue = (category: string, value: string) => {
              const current = filters.find((f) => f.category === category)?.values ?? [];
              const values = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
              const next = used.includes(category)
                ? filters.map((f) => (f.category === category ? { category, values } : f))
                : [...filters, { category, values }];
              change(group.id, { filters: next.filter((f) => f.values.length > 0) });
              setError('');
            };
            const openPicker = () => {
              setPickerId(group.id);
              setError('');
            };
            return (
              <section key={group.id} className="rounded-lg border border-gray-300">
                <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <h3 className="header-text text-lg font-bold">{index === 0 && groups.length > 1 ? 'Everyone Else' : group.name}</h3>
                    <span className="shrink-0 text-sm text-gray-600">{count}</span>
                  </div>
                  {index > 0 && (
                    <button
                      type="button"
                      aria-label={`Delete ${group.name}`}
                      title="Delete group"
                      onClick={() => setDeleting(group)}
                      className="rounded p-1 text-gray-600 hover:bg-gray-100 hover:text-red-700"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                        <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                      </svg>
                    </button>
                  )}
                </div>

                <div className="space-y-4 p-4">
                  {index > 0 && (
                    <label className="block max-w-56 text-xs text-gray-900">
                      <span className="mb-1 block">Group Name*</span>
                      <input required value={group.name} onChange={(e) => change(group.id, { name: e.target.value })} className={field} />
                    </label>
                  )}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                    {WEEK_DAYS.map((day, i) => (
                      <label key={day} className="block text-xs text-gray-900">
                        <span className="mb-1 block">{day}*</span>
                        <input
                          type="number"
                          required
                          min={0}
                          max={24}
                          step="any"
                          value={group.hours[i]}
                          onChange={(e) => change(group.id, { hours: group.hours.map((h, n) => (n === i ? e.target.value : h)) })}
                          className={field}
                        />
                      </label>
                    ))}
                  </div>

                  <div>
                    <div className="mb-1 flex gap-3 text-xs">
                      <span className="text-gray-900">
                        These default hours are for which employees?{index > 0 && '*'}
                      </span>
                      <button type="button" onClick={() => setListedId(listedId === group.id ? '' : group.id)} aria-expanded={listedId === group.id} className="header-text hover:underline">
                        {count}
                      </button>
                    </div>
                    {index === 0 ? (
                      <select aria-label="Employees" className={`${field} max-w-56`}>
                        <option>{groups.length > 1 ? 'All Remaining Employees' : 'All Employees'}</option>
                      </select>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        {filters.map((filter) => (
                          <EmployeeFilterSelect
                            key={filter.category}
                            employees={employees}
                            value={filter.values.length > 1 ? `${filter.values.length} ${filter.category}` : filter.values[0]}
                            category={filter.category}
                            selected={filter.values}
                            onFilter={toggleValue}
                            onSpecific={openPicker}
                            onClear={() => change(group.id, { filters: filters.filter((f) => f !== filter) })}
                          />
                        ))}
                        {picked > 0 && (
                          <div className="flex w-56 items-center rounded-lg border border-gray-400 bg-white text-sm">
                            <button type="button" onClick={openPicker} className="flex-1 px-3 py-2 text-left text-gray-900">
                              Specific people ({picked})
                            </button>
                            <button type="button" aria-label="Remove specific people" onClick={() => change(group.id, { member_ids: [] })} className="px-3 text-gray-600 hover:text-gray-900">
                              ✕
                            </button>
                          </div>
                        )}
                        {!chosenAny && <EmployeeFilterSelect employees={employees} onFilter={toggleValue} onSpecific={openPicker} />}
                        {chosenAny && (used.length < FILTERS.length || picked === 0) && (
                          <EmployeeFilterSelect add employees={employees} used={used} specific={picked === 0} onFilter={toggleValue} onSpecific={openPicker} />
                        )}
                      </div>
                    )}
                    {listedId === group.id && (
                      <ul className="mt-2 max-h-48 max-w-md divide-y divide-gray-200 overflow-y-auto rounded-lg border border-gray-200 text-sm">
                        {members.map((e) => (
                          <li key={e.id} className="flex items-center justify-between gap-3 px-3 py-2">
                            {fullName(e)}
                            {index > 0 && group.member_ids.includes(e.id) && (
                              <button type="button" onClick={() => change(group.id, { member_ids: group.member_ids.filter((id) => id !== e.id) })} className="text-gray-600 hover:text-red-700 hover:underline">
                                Remove
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="text-right text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-full border border-gray-400 bg-white px-5 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Save
          </button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={!!deleting}
        options={{ title: 'Delete Group', message: `Are you sure you want to delete the group "${deleting?.name}"?`, confirmText: 'Delete', isDangerous: true }}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          setGroups((list) => list.filter((g) => g.id !== deleting?.id));
          setDeleting(null);
        }}
      />

      {picking && (
        <AddEmployeesModal
          levelName={picking.name}
          candidates={employees}
          initial={picking.member_ids}
          levelOf={(id) => groups.slice(1).find((g) => g.member_ids.includes(id))?.name ?? ''}
          onClose={() => setPickerId('')}
          onAdd={chooseMembers}
        />
      )}
    </div>
  );
}
