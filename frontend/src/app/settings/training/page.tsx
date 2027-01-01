'use client';

import { FormEvent, Fragment, ReactNode, useEffect, useState } from 'react';
import ActionButtons from '@/components/ActionButtons';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import TrainingForm from '@/components/TrainingForm';
import { newId } from '@/lib/timeOff';
import { TRACKED, Tracked, Training, TrainingCategory, TrainingData, frequencyText, loadTracked, loadTraining, saveTracked, saveTraining } from '@/lib/training';

const BANNER_KEY = 'hrms.training.banner-hidden';
const pill = 'rounded-full border bg-white px-4 py-1.5 text-sm font-semibold text-gray-900 hover:bg-gray-50';
const field = 'w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';

const blank = (): Training => ({ id: '', name: '', categoryId: '', required: true, frequency: 'once', months: '12', dueDays: '', description: '' });

function Modal({ title, onClose, onSubmit, canSave, children }: { title: string; onClose: () => void; onSubmit: () => void; canSave: boolean; children: ReactNode }) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (canSave) onSubmit();
  };
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label={title} className="max-h-[92vh] w-full max-w-md space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
        <h3 className="text-xl font-bold header-text">{title}</h3>
        {children}
        <div className="flex items-center justify-end gap-4">
          <button type="button" onClick={onClose} className="text-sm font-medium header-text hover:underline">
            Cancel
          </button>
          <button type="submit" disabled={!canSave} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-500">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm text-gray-900">
    <span className="mb-1 block">{label}</span>
    {children}
  </label>
);

export default function TrainingPage() {
  const [data, setData] = useState<TrainingData>({ categories: [], trainings: [] });
  const [editing, setEditing] = useState<Training | null>(null);
  const [category, setCategory] = useState<TrainingCategory | null>(null);
  const [confirming, setConfirming] = useState<{ title: string; message: string; run: () => void } | null>(null);
  const [banner, setBanner] = useState(false);
  // The tracked details being edited in Training Settings; null when it is closed.
  const [settings, setSettings] = useState<Tracked | null>(null);

  useEffect(() => {
    setData(loadTraining());
    setBanner(!window.localStorage.getItem(BANNER_KEY));
  }, []);

  const update = (next: TrainingData) => {
    setData(next);
    saveTraining(next);
  };
  const dismissBanner = () => {
    setBanner(false);
    window.localStorage.setItem(BANNER_KEY, '1');
  };

  // An entry with an id replaces that training; the others are added.
  const saveTrainingEntries = (entries: Training[]) => {
    const edited = new Map(entries.filter((e) => e.id).map((e) => [e.id, e]));
    const added = entries.filter((e) => !e.id).map((e) => ({ ...e, id: newId() }));
    update({ ...data, trainings: [...data.trainings.map((t) => edited.get(t.id) ?? t), ...added] });
    setEditing(null);
  };

  const saveCategory = () => {
    if (!category) return;
    const entry = { ...category, name: category.name.trim() };
    update({
      ...data,
      categories: entry.id ? data.categories.map((c) => (c.id === entry.id ? entry : c)) : [...data.categories, { ...entry, id: newId() }],
    });
    setCategory(null);
  };

  const deleteTraining = (target: Training) =>
    setConfirming({
      title: 'Delete Training',
      message: `Are you sure you want to delete the training "${target.name}"?`,
      run: () => update({ ...data, trainings: data.trainings.filter((t) => t.id !== target.id) }),
    });

  // The trainings in a deleted category are kept, without a category.
  const deleteCategory = (target: TrainingCategory) =>
    setConfirming({
      title: 'Delete Category',
      message: `Are you sure you want to delete the category "${target.name}"? Its trainings are kept without a category.`,
      run: () =>
        update({
          categories: data.categories.filter((c) => c.id !== target.id),
          trainings: data.trainings.map((t) => (t.categoryId === target.id ? { ...t, categoryId: '' } : t)),
        }),
    });

  const groups = [{ id: '', name: '' }, ...data.categories];

  if (editing) {
    return (
      <TrainingForm
        training={editing}
        categories={data.categories}
        onAddCategory={(name) => {
          const id = newId();
          update({ ...data, categories: [...data.categories, { id, name }] });
          return id;
        }}
        onSave={saveTrainingEntries}
        onClose={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <h2 className="text-2xl font-bold header-text">Training</h2>
        <button type="button" aria-label="Training settings" aria-haspopup="dialog" onClick={() => setSettings(loadTracked())} className="rounded-full border border-gray-400 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-50">
          ⚙
        </button>
      </div>

      {banner && (
        <div className="flex items-start gap-3 rounded-xl border border-purple-400 bg-purple-50 px-4 py-3">
          <span aria-hidden>🎓</span>
          <div className="flex-1 text-sm text-gray-900">
            <p className="font-semibold text-purple-900">The training content library is now available!</p>
            <p>Browse ready-made training courses and assign them to your team. Click &quot;New Training&quot; and select &quot;Choose Training from Library&quot; to get started.</p>
          </div>
          <button type="button" aria-label="Dismiss" onClick={dismissBanner} className="text-lg leading-none text-purple-900 hover:opacity-70">
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => setEditing(blank())} className={`${pill} border-indigo-600`}>
          ⊕ New Training
        </button>
        <button type="button" onClick={() => setCategory({ id: '', name: '' })} className={`${pill} border-gray-400`}>
          📋 New Category
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-100 text-gray-900">
            <tr>
              <th className="px-3 py-3 font-semibold">Training Name</th>
              <th className="px-3 py-3 font-semibold">Required?</th>
              <th className="px-3 py-3 font-semibold">Frequency</th>
              <th className="px-3 py-3 font-semibold">
                Due <span className="font-normal">(from Hire Date)</span>
              </th>
              <th className="w-24 px-3 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.id}>
                {group.id && (
                  <tr className="group bg-gray-100">
                    <th colSpan={4} className="px-3 py-2 text-left font-semibold text-gray-900">
                      <span aria-hidden className="mr-2">📋</span>
                      {group.name}
                    </th>
                    <td className="px-3 py-1 text-right">
                      <span className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                        <ActionButtons onEdit={() => setCategory(group)} onDelete={() => deleteCategory(group)} />
                      </span>
                    </td>
                  </tr>
                )}
                {data.trainings
                  .filter((t) => t.categoryId === group.id)
                  .map((t) => (
                    <tr key={t.id} className="group border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setEditing(t)} className="text-left text-blue-700 hover:underline">
                          {t.name}
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        {t.required && (
                          <>
                            <span aria-hidden className="text-lg header-text">✓</span>
                            <span className="sr-only">Required</span>
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3 text-gray-900">{frequencyText(t)}</td>
                      <td className="px-3 py-3 text-gray-900">{t.dueDays && `${t.dueDays} ${t.dueDays === '1' ? 'day' : 'days'}`}</td>
                      <td className="px-3 py-1 text-right">
                        <span className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                          <ActionButtons onDelete={() => deleteTraining(t)} />
                        </span>
                      </td>
                    </tr>
                  ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {category && (
        <Modal title={category.id ? 'Rename Category' : 'New Category'} onClose={() => setCategory(null)} onSubmit={saveCategory} canSave={!!category.name.trim()}>
          <Labelled label="Name">
            <input autoFocus required value={category.name} onChange={(e) => setCategory({ ...category, name: e.target.value })} className={field} />
          </Labelled>
        </Modal>
      )}

      {settings && (
        <Modal
          title="Training Settings"
          onClose={() => setSettings(null)}
          onSubmit={() => {
            saveTracked(settings);
            setSettings(null);
          }}
          canSave
        >
          <p className="text-sm text-gray-800">By default, we track the completion date of the training. You can opt to track other training details by checking the appropriate boxes below.</p>
          <div className="space-y-2">
            {(Object.keys(TRACKED) as (keyof Tracked)[]).map((key, i) => (
              <label key={key} className="flex items-center gap-2 text-sm text-gray-900">
                <input type="checkbox" autoFocus={i === 0} checked={settings[key]} onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })} className="h-4 w-4 accent-indigo-600" />
                {TRACKED[key]}
              </label>
            ))}
          </div>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={!!confirming}
        options={{ title: confirming?.title ?? '', message: confirming?.message ?? '', confirmText: 'Delete', isDangerous: true }}
        onConfirm={() => {
          confirming?.run();
          setConfirming(null);
        }}
        onCancel={() => setConfirming(null)}
      />
    </div>
  );
}
