'use client';

import { FormEvent, useEffect, useState } from 'react';
import CategoryDialog from '@/components/CategoryDialog';
import CategoryGlyph from '@/components/CategoryGlyph';
import AccrualSetup from '@/components/AccrualSetup';
import PolicySummary from '@/components/PolicySummary';
import { Accrual, CategorySettings, TimeOffCategory, newAccrual } from '@/lib/timeOff';

const STEPS = ['Basic Info', 'Accrual Setup', 'Summary'];
const field = 'w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';

interface Props {
  categories: TimeOffCategory[];
  /** Preselected when started from a category card. */
  categoryId: string;
  /** The policy being edited; absent for a new one. */
  initial?: { name: string; accrual?: Accrual };
  /** Creates a category straight away and returns its id. */
  onNewCategory: (settings: CategorySettings) => string;
  onCancel: () => void;
  onSave: (categoryId: string, name: string, accrual: Accrual) => void;
}

/**
 * A policy that accrues time. A new one goes through basic info, accrual setup and summary;
 * an existing one is edited on a single page, with its setup locked until asked for.
 */
export default function NewPolicyWizard({ categories, categoryId: initialCategory, initial, onNewCategory, onCancel, onSave }: Props) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial?.name ?? '');
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [addingCategory, setAddingCategory] = useState(false);
  const [accrual, setAccrual] = useState<Accrual>(() => ({ ...newAccrual(categories.find((c) => c.id === initialCategory)?.unit ?? 'hours'), ...initial?.accrual }));
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(true);
  const editing = !!initial;

  const category = categories.find((c) => c.id === categoryId);

  // Asks the Setup & Configuration page around this frame to hide its menu while the wizard is open.
  useEffect(() => {
    const tell = (open: boolean) => window.parent.postMessage({ type: 'setup:full-width', open }, window.location.origin);
    tell(true);
    return () => tell(false);
  }, []);
  const set = (changes: Partial<Accrual>) => setAccrual((a) => ({ ...a, ...changes }));

  // The browser checks required fields before this runs.
  const next = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter a policy name.');
    if (!category) return setError('Choose a category.');
    setError('');
    if (!editing && step < STEPS.length - 1) return setStep(step + 1);
    onSave(category.id, name.trim(), accrual);
  };

  return (
    <div className="space-y-4">
      <button type="button" onClick={onCancel} className="text-sm text-gray-700 hover:underline">
        ‹ Time Off
      </button>
      <h1 className="header-text text-3xl font-bold">
        {editing ? 'Edit Time Off Policy' : 'New Policy'}
        {editing && <span className="ml-4 text-lg text-gray-600">{initial.name}</span>}
      </h1>

      {!editing && (
        <ol className="flex flex-wrap gap-4 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? 'step' : undefined} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${i === step ? 'header-text bg-gray-100 font-semibold' : 'text-gray-700'}`}>
              <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${i <= step ? 'bg-indigo-600 text-white' : 'border border-gray-700'}`}>{i < step ? '✓' : i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
      )}

      <form onSubmit={next} className="space-y-4">
        <div hidden={step === 1} className={`${editing ? '' : 'min-h-80 '}space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm`}>
          {step === 0 && (
            <>
              {editing ? (
                <h2 className="header-text flex items-center gap-3 text-xl font-bold">
                  <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">i</span>
                  </span>
                  Basic Info
                </h2>
              ) : (
                <h2 className="header-text font-semibold">Let&apos;s start with some of the basic info.</h2>
              )}
              <label className="block max-w-56 text-xs text-gray-900">
                <span className="mb-1 block">Policy Name*</span>
                <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Salary Employees" className={field} />
              </label>
              {!editing && (
                <div>
                  <p id="category-question" className="mb-2 text-xs text-gray-900">
                    What category does this belong to?*{' '}
                    <span title="Policies are grouped by category. An employee has one policy in each." className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-gray-600 text-[10px] font-bold text-white">
                      i
                    </span>
                  </p>
                  <div role="radiogroup" aria-labelledby="category-question" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={c.id === categoryId}
                        title={c.name}
                        onClick={() => {
                          setCategoryId(c.id);
                          set({ unit: c.unit ?? 'hours' });
                          setError('');
                        }}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-left shadow-sm ${c.id === categoryId ? 'border-indigo-600 bg-gray-50 ring-1 ring-indigo-600' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
                      >
                        <span className="header-text flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                          <CategoryGlyph name={c.icon} />
                        </span>
                        <span className="min-w-0">
                          <span className="header-text block truncate text-sm font-medium">{c.name}</span>
                          <span className="block text-xs text-gray-600">
                            {c.policies.length} {c.policies.length === 1 ? 'Policy' : 'Policies'}
                          </span>
                        </span>
                      </button>
                    ))}
                    <button type="button" onClick={() => setAddingCategory(true)} className="min-h-16 rounded-xl border border-gray-200 bg-white p-3 text-sm font-medium text-blue-700 shadow-sm hover:bg-gray-50">
                      ⊕ New Category
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 2 && <PolicySummary accrual={accrual} />}
        </div>

        {(editing || step === 1) && <AccrualSetup accrual={accrual} onChange={set} locked={editing && locked} onUnlock={() => setLocked(false)} />}

        {error && (
          <p role="alert" className="text-right text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="sticky bottom-0 flex items-center justify-end gap-4 border-t border-gray-200 bg-gray-50 px-4 py-3">
          <button type="button" onClick={onCancel} className="text-sm font-medium text-blue-700 hover:underline">
            Cancel
          </button>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="rounded-full border border-gray-400 bg-white px-5 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
              Previous Step
            </button>
          )}
          {/* The key stops the Next Step click from also submitting as Save Policy. */}
          <button key={step} type="submit" className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            {editing ? 'Save' : step === STEPS.length - 1 ? 'Save & Finish' : 'Next Step'}
          </button>
        </div>
      </form>

      {/* Outside the wizard's form: the dialog has a form of its own. */}
      {addingCategory && (
        <CategoryDialog
          onClose={() => setAddingCategory(false)}
          onSave={(settings) => {
            setCategoryId(onNewCategory(settings));
            set({ unit: settings.unit });
            setAddingCategory(false);
            setError('');
          }}
        />
      )}
    </div>
  );
}
