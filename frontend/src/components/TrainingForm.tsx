'use client';

import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { EmployeeRow } from '@/components/AddEmployeesModal';
import EmployeeFilterDialog from '@/components/EmployeeFilterDialog';
import SelectWithAdd from '@/components/SelectWithAdd';
import { apiClient } from '@/lib/api';
import { PICKED_KEY, Training, TrainingCategory } from '@/lib/training';
import { COURSES } from '@/lib/trainingLibrary';

const field = 'rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';
const card = 'rounded-xl border border-gray-200 bg-white p-6';
const check = 'h-4 w-4 accent-indigo-600';

const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm text-gray-900">
    <span className="mb-1 block">{label}</span>
    {children}
  </label>
);

interface Props {
  /** The training to edit; one without an id is new. */
  training: Training;
  categories: TrainingCategory[];
  /** Saves a category typed into the Category list and returns its id. */
  onAddCategory: (name: string) => string;
  /** Several trainings when more than one library course was chosen. */
  onSave: (trainings: Training[]) => void;
  onClose: () => void;
}

export default function TrainingForm({ training, categories, onAddCategory, onSave, onClose }: Props) {
  const isNew = !training.id;
  const [source, setSource] = useState<'own' | 'library'>('own');
  // Each way of adding a training keeps what was filled in on it.
  const [drafts, setDrafts] = useState({ own: training, library: { ...training, required: false } });
  const entry = drafts[source];
  // Courses chosen from the library; the settings in Step 2 apply to all of them.
  const [picks, setPicks] = useState<Pick<Training, 'name' | 'description' | 'link'>[]>([]);

  // The card being changed: the next course chosen takes its place. '' when adding.
  const replacing = useRef('');

  // The library opens in its own tab and reports the chosen course through localStorage.
  useEffect(() => {
    const onPick = (e: StorageEvent) => {
      if (e.key !== PICKED_KEY || !e.newValue) return;
      const { name, description, link } = JSON.parse(e.newValue);
      const target = replacing.current;
      replacing.current = '';
      setPicks((old) => {
        // A course already listed is not listed twice.
        if (old.some((x) => x.name === name)) return old;
        const course = { name, description, link };
        return old.some((x) => x.name === target) ? old.map((x) => (x.name === target ? course : x)) : [...old, course];
      });
    };
    window.addEventListener('storage', onPick);
    return () => window.removeEventListener('storage', onPick);
  }, []);
  const [hasDue, setHasDue] = useState(!!training.dueDays);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [picking, setPicking] = useState(false);
  const set = (changes: Partial<Training>) => setDrafts((old) => ({ ...old, [source]: { ...old[source], ...changes } }));

  useEffect(() => {
    apiClient
      .getEmployees()
      .then((r) => setEmployees(r.data as EmployeeRow[]))
      .catch(() => setEmployees([]));
  }, []);

  // Asks the Setup & Configuration page around this frame to hide its menu while the form is open.
  useEffect(() => {
    const tell = (open: boolean) => window.parent.postMessage({ type: 'setup:full-width', open }, window.location.origin);
    tell(true);
    return () => tell(false);
  }, []);

  // 'yearly' is how the ready-made courses say every 1 year.
  const every = entry.frequency === 'yearly' ? '1' : entry.months;
  const everyUnit = entry.frequency === 'yearly' ? 'years' : (entry.unit ?? 'months');
  const filters = entry.filters ?? [];
  const canSave = (source === 'library' ? picks.length > 0 : !!entry.name.trim()) && (entry.frequency !== 'months' || Number(entry.months) >= 1) && (!entry.required || !hasDue || entry.dueDays !== '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const saved = { ...entry, dueDays: entry.required && hasDue ? entry.dueDays : '' };
    onSave(source === 'library' ? picks.map((course) => ({ ...saved, ...course })) : [{ ...saved, name: entry.name.trim() }]);
  };

  const categoryField = (
    <>
    <div className="w-56 text-sm text-gray-900">
      <span className="mb-1 block">Category</span>
      <SelectWithAdd
        storageKey="hrms.training.category-options"
        defaults={categories.map((c) => c.name)}
        value={categories.find((c) => c.id === entry.categoryId)?.name ?? ''}
        // A name just added is not in `categories` yet, so onAdd has already set its id.
        onChange={(name) => {
          const match = categories.find((c) => c.name === name);
          if (match || !name) set({ categoryId: match?.id ?? '' });
        }}
        onAdd={(name) => set({ categoryId: onAddCategory(name) })}
        placeholder="-Select-"
        noun="category"
        inputClass={field}
      />
    </div>
    </>
  );
  const frequencyFields = (
    <>
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-48">
        <Labelled label="Frequency*">
          <select
            value={entry.frequency === 'once' ? 'once' : 'renewing'}
            onChange={(e) => set(e.target.value === 'once' ? { frequency: 'once' } : { frequency: 'months', months: '1', unit: 'years' })}
            className={`${field} w-full`}
          >
            <option value="once">One Time</option>
            <option value="renewing">Renewing</option>
          </select>
        </Labelled>
      </div>
      {entry.frequency !== 'once' && (
        <>
          <span className="pb-2 text-sm text-gray-900">every</span>
          <input type="number" min={1} aria-label="Renews every" value={every} onChange={(e) => set({ frequency: 'months', months: e.target.value, unit: everyUnit })} className={`${field} w-16`} />
          <select aria-label="Renewal unit" value={everyUnit} onChange={(e) => set({ frequency: 'months', months: every, unit: e.target.value as 'years' | 'months' })} className={`${field} w-28`}>
            <option value="years">Years</option>
            <option value="months">Months</option>
          </select>
        </>
      )}
    </div>
    </>
  );
  const requiredFields = (
    <>
    <label className="flex items-center gap-2 text-sm font-semibold text-gray-900">
      <input type="checkbox" checked={entry.required} onChange={(e) => set({ required: e.target.checked })} className={check} />
      This training is required for...
    </label>
    {entry.required && (
      <div className="ml-6 space-y-3 text-sm text-gray-900">
        <div className="flex flex-wrap items-center gap-2">
          <span aria-hidden>👥</span>
          <span>{filters.length ? 'Just These Employees' : 'All Employees'}</span>
          <button type="button" onClick={() => setPicking(true)} className="text-blue-700 hover:underline">
            Edit
          </button>
        </div>
        {filters.length > 0 && (
          <ul className="ml-6 space-y-1">
            {filters.flatMap((f) =>
              f.values.map((value) => (
                <li key={`${f.category}:${value}`} className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Remove ${value}`}
                    title="Remove"
                    onClick={() => set({ filters: filters.map((x) => (x.category === f.category ? { ...x, values: x.values.filter((v) => v !== value) } : x)).filter((x) => x.values.length) })}
                    className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-gray-900 text-[9px] leading-none text-white hover:bg-red-700"
                  >
                    ✕
                  </button>
                  {value}
                </li>
              )),
            )}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={hasDue} onChange={(e) => setHasDue(e.target.checked)} className={check} />
            Due within
          </label>
          <input
            type="number"
            min={0}
            aria-label="Days after hire date"
            value={entry.dueDays}
            onChange={(e) => {
              set({ dueDays: e.target.value });
              setHasDue(e.target.value !== '');
            }}
            className={`${field} w-20`}
          />
          <span>days after hire date</span>
        </div>
      </div>
    )}
    </>
  );

  const openLibrary = (target = '') => {
    replacing.current = target;
    window.open('/training-library', 'training-library');
  };

  const footer = (
    <div className="flex items-center justify-end gap-5 border-t border-gray-200 pt-4">
      <button type="button" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">
        Cancel
      </button>
      <button type="submit" disabled={!canSave} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-500">
        Save
      </button>
    </div>
  );

  const choice = (value: 'own' | 'library', icon: string, title: string, text: string) => (
    <button
      type="button"
      aria-pressed={source === value}
      onClick={() => setSource(value)}
      className={`flex w-full max-w-xs items-start gap-3 rounded-xl border p-3 text-left ${source === value ? 'border-indigo-600 bg-gray-50' : 'border-gray-200 bg-white shadow-sm hover:bg-gray-50'}`}
    >
      <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${source === value ? 'bg-indigo-600' : 'bg-gray-100'}`}>
        {icon}
      </span>
      <span>
        <span className="block text-sm font-semibold header-text">{title}</span>
        <span className="block text-xs text-gray-700">{text}</span>
      </span>
    </button>
  );

  return (
    <div className="space-y-4">
      <div>
        <button type="button" onClick={onClose} className="text-xs text-gray-700 hover:underline">
          ‹ Training
        </button>
        <h2 className="mt-1 text-3xl font-bold header-text">{isNew ? 'New Training' : 'Edit Training'}</h2>
      </div>

      {isNew && (
        <div className={`${card} flex flex-wrap gap-3`}>
          {choice('own', '🎓', 'Create Your Own Training', 'Add your own content to create personalized training that fits your needs.')}
          {choice('library', '📚', 'Choose Training from Library', 'Browse and select from pre-existing trainings in the library.')}
        </div>
      )}

      {source === 'library' ? (
        <form onSubmit={submit} className="space-y-4">
          <div className={`${card} space-y-4`}>
            <h3 className="text-xl font-bold header-text">Step 1</h3>
            {picks.map((pick) => (
              <div key={pick.name} className="flex flex-wrap items-center gap-4 border border-gray-200 p-4">
                <span aria-hidden className="flex h-20 w-40 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-4xl">
                  {COURSES.find((course) => course.name === pick.name)?.icon ?? '🎓'}
                </span>
                <div className="min-w-[14rem] flex-1">
                  <p className="text-sm font-semibold text-gray-900">{pick.name}</p>
                  <p className="text-xs text-gray-700">{pick.description}</p>
                </div>
                <button type="button" aria-label={`Change ${pick.name}`} onClick={() => openLibrary(pick.name)} className="rounded-full border border-indigo-600 bg-white px-4 py-1.5 text-sm font-semibold text-gray-900 hover:bg-indigo-50">
                  ✎ Change
                </button>
                <button type="button" aria-label={`Remove ${pick.name}`} onClick={() => setPicks((old) => old.filter((x) => x.name !== pick.name))} className="rounded-full border border-gray-400 bg-white px-4 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50">
                  ✕ Remove
                </button>
              </div>
            ))}
            <button type="button" onClick={() => openLibrary()} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {picks.length ? '⊕ Add Another Training' : 'Choose Training'}
            </button>
            <h3 className="text-xl font-bold header-text">Step 2</h3>
            {categoryField}
            {frequencyFields}
            {requiredFields}
          </div>
          {footer}
        </form>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className={`${card} space-y-4`}>
            <div className="w-full max-w-xs">
              <Labelled label="Training Name*">
                <input autoFocus required value={entry.name} onChange={(e) => set({ name: e.target.value })} className={`${field} w-full`} />
              </Labelled>
            </div>
            <div className="w-full max-w-xs">
              <Labelled label="Description">
                <textarea rows={3} value={entry.description} onChange={(e) => set({ description: e.target.value })} className={`${field} w-full`} />
              </Labelled>
            </div>
            <div className="w-full max-w-sm">
              <Labelled label="Link (URL)">
                <input type="url" value={entry.link ?? ''} onChange={(e) => set({ link: e.target.value })} className={`${field} w-full`} />
              </Labelled>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-900">
              <input type="checkbox" checked={!!entry.selfComplete} onChange={(e) => set({ selfComplete: e.target.checked })} className={check} />
              Allow assigned employees to mark this training complete
            </label>
            {categoryField}
            {frequencyFields}

            <div className="space-y-2">
              <label className="inline-block cursor-pointer rounded-full border border-gray-400 bg-white px-4 py-1.5 text-sm font-semibold text-gray-900 focus-within:ring-2 focus-within:ring-indigo-600 hover:bg-gray-50">
                Add Company Files
                <input
                  type="file"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []).map((f) => f.name);
                    set({ files: Array.from(new Set([...(entry.files ?? []), ...picked])) });
                    e.target.value = '';
                  }}
                />
              </label>
              {!!entry.files?.length && (
                <>
                  <ul className="space-y-1 text-sm text-gray-900">
                    {entry.files.map((name) => (
                      <li key={name} className="flex items-center gap-2">
                        <span aria-hidden>📎</span>
                        {name}
                        <button type="button" aria-label={`Remove ${name}`} onClick={() => set({ files: entry.files?.filter((f) => f !== name) })} className="text-gray-500 hover:text-red-700">
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-gray-500">Only the file names are saved for now; the files are not uploaded.</p>
                </>
              )}
            </div>

            {requiredFields}
          </div>

          {footer}
        </form>
      )}

      {picking && (
        <EmployeeFilterDialog
          employees={employees}
          filters={filters}
          onClose={() => setPicking(false)}
          onSave={(next) => {
            set({ filters: next });
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}
