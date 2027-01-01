'use client';

import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import PolicyTypeDialog from '@/components/PolicyTypeDialog';
import CategoryGlyph, { CalendarHeart } from '@/components/CategoryGlyph';
import NewPolicyWizard from '@/components/NewPolicyWizard';
import CategoryDialog from '@/components/CategoryDialog';
import PolicyHistoryDialog from '@/components/PolicyHistoryDialog';
import EventPolicyDialog from '@/components/EventPolicyDialog';
import { addNepalLeave, hasNepalLeave } from '@/lib/nepalLeave';
import DefaultHours from '@/components/DefaultHours';
import AddEmployeesModal, { EmployeeRow, fullName } from '@/components/AddEmployeesModal';
import { CategorySettings, EventRules, PolicyType, TimeOffCategory, TimeOffPolicy, eventText, loadTimeOff, logged, newId, saveTimeOff } from '@/lib/timeOff';


const pill = 'rounded-full border border-indigo-600 bg-white px-4 py-1.5 text-sm font-medium text-gray-900 hover:bg-indigo-50';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const peopleIn = (category: TimeOffCategory) => new Set(category.policies.flatMap((p) => p.member_ids)).size;

function GearMenu({ label, items }: { label: string; items: { label: string; onClick: () => void }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.currentTarget.focus();
          setOpen((o) => !o);
        }}
        className="flex items-center gap-1 rounded-full border border-gray-400 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-50"
      >
        ⚙ <span className="text-xs">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-52 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className="block w-full px-4 py-2.5 text-left text-sm text-gray-900 hover:bg-gray-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** What the name dialog is being used for. */
type Dialog =
  | { kind: 'rename-category'; category: TimeOffCategory }
  | { kind: 'new-policy'; categoryId: string; type: PolicyType }
  | { kind: 'rename-policy'; policy: TimeOffPolicy };

const TYPE_LABELS: Record<PolicyType, string> = { accrual: 'Accruing Policy', flexible: 'Flexible Policy', manual: 'Manually Managed Policy', event: 'Per Event Policy' };

const DIALOG_TITLES: Record<Dialog['kind'], string> = {
  'rename-category': 'Rename Category',
  'new-policy': 'New Policy',
  'rename-policy': 'Rename Policy',
};

function NameDialog({
  dialog,
  categories,
  onClose,
  onSave,
}: {
  dialog: Dialog;
  categories: TimeOffCategory[];
  onClose: () => void;
  onSave: (name: string, categoryId: string) => void;
}) {
  const [name, setName] = useState(
    dialog.kind === 'rename-category' ? dialog.category.name : dialog.kind === 'rename-policy' ? dialog.policy.name : '',
  );
  const [categoryId, setCategoryId] = useState(dialog.kind === 'new-policy' ? dialog.categoryId : '');
  const field = 'w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSave(name.trim(), categoryId);
  };

  const labelled = (label: string, control: ReactNode) => (
    <label className="block text-sm text-gray-900">
      <span className="mb-1 block">{label}</span>
      {control}
    </label>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <form onSubmit={submit} role="dialog" aria-label={DIALOG_TITLES[dialog.kind]} className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-2xl">
        <h3 className="text-xl font-bold header-text">{DIALOG_TITLES[dialog.kind]}</h3>
        {labelled('Name', <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} className={field} />)}
        {dialog.kind === 'new-policy' &&
          labelled(
            'Category',
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={field}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>,
          )}
        <div className="flex items-center justify-end gap-4">
          <button type="button" onClick={onClose} className="text-sm font-medium header-text hover:underline">
            Cancel
          </button>
          <button type="submit" disabled={!name.trim()} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-500">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

export default function TimeOffPage() {
  const [categories, setCategories] = useState<TimeOffCategory[]>([]);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  // '' is the overview; otherwise the id of the policy being viewed.
  const [policyId, setPolicyId] = useState('');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  // The delete waiting to be confirmed.
  const [confirming, setConfirming] = useState<{ title: string; message: string; run: () => void } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Category a new policy is being started in, while its kind is being chosen.
  const [typingFor, setTypingFor] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  // Category the accrual wizard was started from; null when it is closed.
  const [wizardFor, setWizardFor] = useState<string | null>(null);
  // The accruing policy open in the wizard for editing.
  const [editing, setEditing] = useState<TimeOffPolicy | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  // The per-event policy form: a new one in a category, or an existing one.
  const [eventForm, setEventForm] = useState<{ categoryId: string; policy?: TimeOffPolicy } | null>(null);
  // The settings screen open in place of the overview, if any.
  const [screen, setScreen] = useState<'' | 'hours' | 'import'>('');

  useEffect(() => {
    setCategories(loadTimeOff());
    apiClient
      .getEmployees()
      .then((r) => setEmployees(r.data as EmployeeRow[]))
      .catch(() => setEmployees([]));
  }, []);

  const update = (next: TimeOffCategory[]) => {
    setCategories(next);
    saveTimeOff(next);
  };
  const updatePolicies = (change: (policies: TimeOffPolicy[], category: TimeOffCategory) => TimeOffPolicy[]) =>
    update(categories.map((c) => ({ ...c, policies: change(c.policies, c) })));

  const category = categories.find((c) => c.policies.some((p) => p.id === policyId));
  const policy = category?.policies.find((p) => p.id === policyId);
  const members = policy ? employees.filter((e) => policy.member_ids.includes(e.id)).sort((a, b) => fullName(a).localeCompare(fullName(b))) : [];

  const addCategory = (settings: CategorySettings) => {
    const id = newId();
    update([...categories, { id, ...settings, policies: [] }]);
    return id;
  };

  const newPolicy = (categoryId = categories[0]?.id) => {
    if (categoryId) setTypingFor(categoryId);
    else setAddingCategory(true);
  };

  const saveName = (name: string, categoryId: string) => {
    if (!dialog) return;
    if (dialog.kind === 'rename-category') {
      update(categories.map((c) => (c.id === dialog.category.id ? { ...c, name } : c)));
    } else if (dialog.kind === 'new-policy') {
      updatePolicies((list, c) => (c.id === categoryId ? [...list, { id: newId(), name, type: dialog.type, member_ids: [], history: logged({}, 'Policy created') }] : list));
    } else {
      updatePolicies((list) => list.map((p) => (p.id === dialog.policy.id ? { ...p, name, history: logged(p, `Renamed from "${p.name}" to "${name}"`) } : p)));
    }
    setDialog(null);
  };

  const deleteCategory = (target: TimeOffCategory) =>
    setConfirming({
      title: 'Delete Category',
      message: `Are you sure you want to delete the category "${target.name}" and its ${plural(target.policies.length, 'policy', 'policies')}?`,
      run: () => {
        if (category?.id === target.id) setPolicyId('');
        update(categories.filter((c) => c.id !== target.id));
      },
    });

  const deletePolicy = (target: TimeOffPolicy) =>
    setConfirming({
      title: 'Delete Policy',
      message: `Are you sure you want to delete the policy "${target.name}"?`,
      run: () => {
        setPolicyId('');
        updatePolicies((list) => list.filter((p) => p.id !== target.id));
      },
    });

  // Members are not copied: they can only be on one policy in the category.
  const duplicatePolicy = (target: TimeOffPolicy) => {
    const id = newId();
    const copy: TimeOffPolicy = { id, name: `${target.name} (Copy)`, type: target.type, accrual: target.accrual, event: target.event, member_ids: [], history: logged({}, `Duplicated from "${target.name}"`) };
    updatePolicies((list, c) => (c.id === category?.id ? [...list, copy] : list));
    setPolicyId(id);
  };

  // An employee has one policy per category: adding here takes them off the others in it.
  const addMembers = (ids: string[], effective = 'hire') => {
    updatePolicies((list, c) =>
      c.id !== category?.id
        ? list
        : list.map((p) => {
            const others = p.member_ids.filter((id) => !ids.includes(id));
            if (p.id !== policyId) return { ...p, member_ids: others };
            return { ...p, history: logged(p, `${plural(ids.length, 'employee', 'employees')} added`), member_ids: [...others, ...ids], effective: { ...p.effective, ...Object.fromEntries(ids.map((id) => [id, effective])) } };
          }),
    );
    setPickerOpen(false);
  };

  const removeMember = (employeeId: string) =>
    updatePolicies((list) => list.map((p) => (p.id === policyId ? { ...p, member_ids: p.member_ids.filter((id) => id !== employeeId), history: logged(p, 'Employee removed') } : p)));

  // Keeps the members; anyone moved into a category leaves its other policies.
  const saveEdit = (target: TimeOffPolicy, categoryId: string, name: string, accrual: TimeOffPolicy['accrual']) =>
    update(
      categories.map((c) => {
        const others = c.policies.filter((p) => p.id !== target.id);
        if (c.id !== categoryId) return { ...c, policies: others };
        const saved = { ...target, name, accrual, history: logged(target, 'Policy settings edited') };
        if (others.length < c.policies.length) return { ...c, policies: c.policies.map((p) => (p.id === target.id ? saved : p)) };
        return { ...c, policies: [...others.map((p) => ({ ...p, member_ids: p.member_ids.filter((id) => !target.member_ids.includes(id)) })), saved] };
      }),
    );

  const saveEvent = (name: string, event: EventRules) => {
    if (!eventForm) return;
    const { categoryId, policy: target } = eventForm;
    const id = target?.id ?? newId();
    updatePolicies((list, c) => {
      if (c.id !== categoryId) return list;
      if (!target) return [...list, { id, name, type: 'event', event, member_ids: [], history: logged({}, 'Policy created') }];
      return list.map((p) => (p.id === id ? { ...p, name, event, history: logged(p, 'Policy settings edited') } : p));
    });
    setEventForm(null);
    setPolicyId(id);
  };

  if (wizardFor !== null) {
    const closeWizard = () => {
      setWizardFor(null);
      setEditing(null);
    };
    return (
      <NewPolicyWizard
        categories={categories}
        categoryId={wizardFor}
        initial={editing ?? undefined}
        onNewCategory={addCategory}
        onCancel={closeWizard}
        onSave={(categoryId, name, accrual) => {
          const id = editing?.id ?? newId();
          if (editing) saveEdit(editing, categoryId, name, accrual);
          else updatePolicies((list, c) => (c.id === categoryId ? [...list, { id, name, type: 'accrual', accrual, member_ids: [], history: logged({}, 'Policy created') }] : list));
          closeWizard();
          setPolicyId(id);
        }}
      />
    );
  }

  if (screen === 'hours') return <DefaultHours employees={employees} onClose={() => setScreen('')} />;

  if (screen === 'import') {
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => setScreen('')} className="text-sm text-gray-700 hover:underline">
          ‹ Time Off
        </button>
        <h1 className="header-text text-3xl font-bold">Time Off Import</h1>
        <p className="text-gray-600">Importing time off isn&apos;t available yet.</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="border-b border-gray-300 pb-4 text-2xl font-bold header-text">Time Off</h1>

      <div className="mt-6 flex gap-6">
        <aside className="w-44 shrink-0 divide-y divide-gray-200">
          <div className="pb-3">
            <button
              type="button"
              onClick={() => setPolicyId('')}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${!policy ? 'bg-gray-100 font-semibold header-text' : 'text-gray-700 hover:bg-gray-50'}`}
            >
              Overview
            </button>
          </div>
          {categories.map((c) => (
            <div key={c.id} className="py-3">
              <div className="flex items-center gap-2 px-3 py-1 text-sm font-semibold text-gray-900">
                <CategoryGlyph name={c.icon} className="h-4 w-4" />
                {c.name}
              </div>
              {c.policies.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPolicyId(p.id)}
                  className={`block w-full rounded-lg px-3 py-1.5 text-left text-sm ${p.id === policyId ? 'bg-gray-100 font-semibold header-text' : 'text-gray-700 hover:bg-gray-50'}`}
                >
                  {p.name} ({p.member_ids.length})
                </button>
              ))}
            </div>
          ))}
        </aside>

        {policy && category ? (
          <section className="min-w-0 flex-1 space-y-4">
            <h2 className="header-text flex items-center gap-3 text-2xl font-bold">
              <CalendarHeart className="h-6 w-6" />
              {policy.name}
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setPickerOpen(true)} className={pill}>
                ⊕ Add Employees
              </button>
              <button
                type="button"
                onClick={() => {
                  // Accruing and per-event policies have a setup to edit; the others just have a name.
                  if (policy.type === 'event') return setEventForm({ categoryId: category.id, policy });
                  if (policy.type !== 'accrual') return setDialog({ kind: 'rename-policy', policy });
                  setEditing(policy);
                  setWizardFor(category.id);
                }}
                className="rounded-full border border-gray-400 bg-white px-4 py-1.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
              >
                ✎ Edit Policy
              </button>
              <div className="ml-auto flex items-center gap-4">
                {policy.type && (
                  <span className="flex items-center gap-2 text-sm text-gray-700">
                    <span aria-hidden>⏱</span>
                    {TYPE_LABELS[policy.type]}
                  </span>
                )}
                <GearMenu
                  label="Policy settings"
                  items={[
                    ...(policy.type === 'accrual'
                      ? [
                          { label: 'Policy Edit History', onClick: () => setHistoryOpen(true) },
                          { label: 'Duplicate Policy', onClick: () => duplicatePolicy(policy) },
                        ]
                      : policy.type === 'event'
                        ? [
                            { label: 'Policy Edit History', onClick: () => setHistoryOpen(true) },
                            { label: 'Duplicate Policy', onClick: () => duplicatePolicy(policy) },
                          ]
                        : [{ label: 'Rename Policy', onClick: () => setDialog({ kind: 'rename-policy', policy }) }]),
                    { label: 'Delete Policy', onClick: () => deletePolicy(policy) },
                  ]}
                />
              </div>
            </div>
            {policy.event && <p className="text-sm text-gray-900">{eventText(policy.event)}</p>}
            {members.length === 0 ? (
              <div className="py-16 text-center">
                <svg viewBox="0 0 24 24" className="mx-auto h-32 w-32 text-gray-400" fill="currentColor" aria-hidden>
                  <path d="M7 1a1 1 0 011 1v1h8V2a1 1 0 112 0v1h1a3 3 0 013 3v13a3 3 0 01-3 3H5a3 3 0 01-3-3V6a3 3 0 013-3h1V2a1 1 0 011-1zM4 9v10a1 1 0 001 1h14a1 1 0 001-1V9H4zm8 9.5l-3.6-3.5a2.3 2.3 0 013.6-2.8 2.3 2.3 0 013.6 2.8z" />
                </svg>
                <p className="mt-4 text-xl font-bold text-gray-600">There&apos;s nobody on this policy right now.</p>
                <p className="mt-2 text-sm text-gray-600">Should there be? Start adding employees below.</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200">
                {members.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-4 px-4 py-3">
                    <a href={`/hr/people/employees/${e.id}`} target="_top" className="font-medium header-text hover:underline">
                      {fullName(e)}
                    </a>
                    {policy.effective?.[e.id] && (
                      <span className="ml-auto text-sm text-gray-600">
                        From {policy.effective[e.id] === 'hire' ? 'hire date' : policy.effective[e.id]}
                      </span>
                    )}
                    <button type="button" onClick={() => removeMember(e.id)} className="text-sm text-gray-600 hover:text-red-700 hover:underline">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <section className="min-w-0 flex-1 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold header-text">Overview</h2>
              <GearMenu
                label="Time off settings"
                items={[
                  { label: 'Default Hours Per Day', onClick: () => setScreen('hours') },
                  { label: 'Time Off Import', onClick: () => setScreen('import') },
                ]}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => newPolicy()} className={pill}>
                ⊕ New Policy
              </button>
              {!hasNepalLeave(categories) && (
                <button type="button" onClick={() => update(addNepalLeave(categories))} className={pill}>
                  ⊕ Add Nepal Labour Act Leave
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => (
                <div key={c.id} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 header-text">
                    <CategoryGlyph name={c.icon} />
                  </div>
                  <h3 className="mt-3 font-medium header-text">{c.name}</h3>
                  <p className="text-xs text-gray-600">
                    {plural(c.policies.length, 'policy', 'policies')} · {plural(peopleIn(c), 'person', 'people')}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <button type="button" onClick={() => newPolicy(c.id)} className={pill}>
                      Add Policy
                    </button>
                    <GearMenu
                      label={`${c.name} settings`}
                      items={[
                        { label: 'Rename Category', onClick: () => setDialog({ kind: 'rename-category', category: c }) },
                        { label: 'Delete Category', onClick: () => deleteCategory(c) },
                      ]}
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setAddingCategory(true)}
                className="min-h-36 rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm hover:bg-gray-50"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-2xl header-text" aria-hidden>
                  +
                </span>
                <span className="mt-3 block font-medium header-text">New Category</span>
              </button>
            </div>
          </section>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!confirming}
        options={{ title: confirming?.title ?? '', message: confirming?.message ?? '', confirmText: 'Delete', isDangerous: true }}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          confirming?.run();
          setConfirming(null);
        }}
      />

      {typingFor && (
        <PolicyTypeDialog
          onClose={() => setTypingFor('')}
          onChoose={(type) => {
            if (type === 'accrual') setWizardFor(typingFor);
            else if (type === 'event') setEventForm({ categoryId: typingFor });
            else setDialog({ kind: 'new-policy', categoryId: typingFor, type });
            setTypingFor('');
          }}
        />
      )}

      {eventForm && <EventPolicyDialog policy={eventForm.policy} onClose={() => setEventForm(null)} onSave={saveEvent} />}

      {addingCategory && (
        <CategoryDialog
          onClose={() => setAddingCategory(false)}
          onSave={(settings) => {
            addCategory(settings);
            setAddingCategory(false);
          }}
        />
      )}

      {dialog && <NameDialog dialog={dialog} categories={categories} onClose={() => setDialog(null)} onSave={saveName} />}

      {historyOpen && policy && <PolicyHistoryDialog policy={policy} onClose={() => setHistoryOpen(false)} />}

      {pickerOpen && policy && category && (
        <AddEmployeesModal
          levelName={policy.name}
          // Someone with no gender on record is still listed.
          candidates={employees.filter((e) => !policy.member_ids.includes(e.id) && (!policy.event || policy.event.eligible === 'all' || !e.gender || e.gender === policy.event.eligible))}
          levelOf={(id) => category.policies.find((p) => p.member_ids.includes(id))?.name ?? ''}
          onClose={() => setPickerOpen(false)}
          forPolicy
          onAdd={addMembers}
        />
      )}
    </div>
  );
}
