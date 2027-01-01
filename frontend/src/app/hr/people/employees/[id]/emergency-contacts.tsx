'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { getErrorMessage } from '@/lib/api';
import { FieldIcon, hasFieldIcon } from '../new/field-icons';
import { COUNTRIES } from '../new/record-sections';

export type Contact = Record<string, string>;

/** Contact value -> the form field that holds the same thing for the primary contact. */
export const FORM_FIELDS: Record<string, string> = {
  name: 'emergency_name',
  relationship: 'emergency_relationship',
  work_phone: 'emergency_work_phone',
  work_ext: 'emergency_work_ext',
  home_phone: 'emergency_home_phone',
  mobile_phone: 'emergency_mobile_phone',
  email: 'emergency_email',
  street_1: 'emergency_street_1',
  street_2: 'emergency_street_2',
  city: 'emergency_city',
  state: 'emergency_state',
  zip: 'emergency_zip_code',
  country: 'emergency_country',
};
const RELATIONSHIPS = ['Spouse', 'Parent', 'Child', 'Sibling', 'Relative', 'Friend', 'Other'];

const primaryIndex = (list: Contact[]) => Math.max(0, list.findIndex((c) => c.primary === 'yes'));

/** The saved contacts. The primary one follows the form's own fields, which the edit form changes. */
export function readContacts(details: Record<string, any>): Contact[] {
  const fromForm: Contact = Object.fromEntries(Object.entries(FORM_FIELDS).flatMap(([key, field]) => (details[field] ? [[key, String(details[field])]] : [])));
  const list: Contact[] = Array.isArray(details.emergency_contact_list) ? details.emergency_contact_list : [];
  if (!Object.keys(fromForm).length) return list;
  if (!list.length) return [{ ...fromForm, primary: 'yes' }];
  const at = primaryIndex(list);
  return list.map((c, i) => (i === at ? { ...c, ...fromForm } : c));
}

/** What to store: the whole list, with the primary contact copied into the form's fields. */
export function contactDetails(details: Record<string, any>, list: Contact[]) {
  const next: Record<string, any> = { ...details, emergency_contact_list: list };
  const primary = list[primaryIndex(list)];
  Object.entries(FORM_FIELDS).forEach(([key, field]) => {
    if (primary?.[key]) next[field] = primary[key];
    else delete next[field];
  });
  delete next.emergency_primary_contact;
  return next;
}

const box = 'w-full min-h-[46px] px-4 py-2 border border-gray-400 rounded-xl shadow-sm text-sm text-gray-800 bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:shadow-none disabled:border-gray-300';

interface Props {
  contacts: Contact[];
  canEdit: boolean;
  onSave: (contacts: Contact[]) => Promise<void>;
}

export default function EmergencyContacts({ contacts, canEdit, onSave }: Props) {
  const [draft, setDraft] = useState<Contact[] | null>(null); // null = nothing changed
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const rows = draft ?? contacts;
  // Contact waiting for the user to confirm its removal.
  const [removing, setRemoving] = useState<number | null>(null);
  const blank = (): Contact => (rows.length ? {} : { primary: 'yes' });

  const set = (i: number, key: string, value: string) =>
    setDraft(rows.map((c, x) => (x === i ? { ...c, [key]: value } : key === 'primary' && value ? { ...c, primary: '' } : c)));
  const cancel = () => {
    setError('');
    setDraft(null);
  };

  // Deleting a saved contact is saved at once. New contacts are always after the saved ones.
  const remove = async () => {
    const i = removing;
    if (i === null) return;
    setRemoving(null);
    setError('');
    const saved = i < contacts.length ? contacts.filter((_, x) => x !== i) : contacts;
    const left = rows.filter((_, x) => x !== i);
    if (saved !== contacts) {
      setSaving(true);
      try {
        await onSave(saved);
      } catch (e) {
        setError(getErrorMessage(e, 'Could not delete the contact'));
        return;
      } finally {
        setSaving(false);
      }
    }
    // Keep the form open only while something else is still unsaved.
    setDraft(left.length && JSON.stringify(left) !== JSON.stringify(saved) ? left : null);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const filled = rows
      .map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)) as Contact)
      .filter((c) => Object.keys(c).some((k) => k !== 'primary'));
    if (filled.some((c) => !c.name)) return setError('Name is required for each contact');
    setSaving(true);
    setError('');
    try {
      await onSave(filled);
      setDraft(null);
    } catch (e) {
      setError(getErrorMessage(e, 'Could not save the contacts'));
    } finally {
      setSaving(false);
    }
  };

  if (draft === null && !contacts.length) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-5 py-6 text-center">
        <svg viewBox="0 0 120 144" className="w-28 h-36 mx-auto" fill="none" stroke="#8b8b8b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M24 22h56l30 32v84H28z" fill="#d4d4d4" stroke="none" />
          <path d="M8 108V8h70l30 30v92H8v-14M78 8v30h30" />
          <path d="M26 34h42M26 52h66M26 70h68" />
          <path d="M28 88h62v20H28z" strokeDasharray="8 8" />
        </svg>
        <p className="mt-6 text-xl font-bold text-gray-600">No emergency contacts have been added for this employee.</p>
        {canEdit && (
          <button type="button" onClick={() => setDraft([blank()])} className="mt-8 mb-1 px-5 py-2.5 rounded-full border border-indigo-600 text-indigo-700 text-sm font-semibold hover:bg-indigo-50">
            + Add Contact
          </button>
        )}
      </div>
    );
  }

  const text = (c: Contact, i: number, key: string, label: string, width: string, icon = '', type = 'text') => (
    <label className={`block w-full ${width}`}>
      <span className="block text-sm text-gray-900 mb-1">
        {label}
        {key === 'name' && '*'}
      </span>
      <span className="relative block">
        <FieldIcon name={icon} />
        <input type={type} value={c[key] || ''} disabled={!canEdit} onChange={(e) => set(i, key, e.target.value)} className={`${box} ${hasFieldIcon(icon) ? '!pl-10' : ''}`} />
      </span>
    </label>
  );
  const select = (c: Contact, i: number, key: string, label: string, options: string[], width: string) => (
    <label className={`block w-full ${width}`}>
      <span className="block text-sm text-gray-900 mb-1">{label}</span>
      <select value={c[key] || ''} disabled={!canEdit} onChange={(e) => set(i, key, e.target.value)} className={box}>
        <option value="">–Select–</option>
        {/* A value typed earlier stays selectable. */}
        {(c[key] && !options.includes(c[key]) ? [c[key], ...options] : options).map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );

  return (
    <>
    <form onSubmit={save} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {rows.map((c, i) => (
        <div key={i} className="flex items-start gap-3 pb-6 mb-6 border-b border-gray-100">
          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex flex-wrap items-end gap-4">
              {text(c, i, 'name', 'Name', 'sm:w-64')}
              {select(c, i, 'relationship', 'Relationship', RELATIONSHIPS, 'sm:w-44')}
              <label className="flex items-center gap-2 min-h-[46px] text-sm text-gray-800">
                <input type="checkbox" checked={c.primary === 'yes'} disabled={!canEdit} onChange={(e) => set(i, 'primary', e.target.checked ? 'yes' : '')} className="w-5 h-5 accent-indigo-600" />
                Primary Contact
              </label>
            </div>
            <div className="flex flex-wrap gap-4">
              {text(c, i, 'work_phone', 'Work Phone', 'sm:w-48', 'work_phone')}
              {text(c, i, 'work_ext', 'Ext', 'sm:w-20')}
            </div>
            {text(c, i, 'home_phone', 'Home Phone', 'sm:w-48', 'home_phone')}
            {text(c, i, 'mobile_phone', 'Mobile Phone', 'sm:w-48', 'mobile_phone')}
            {text(c, i, 'email', 'Email', 'sm:w-80', '', 'email')}
            <h4 className="text-xl font-bold text-indigo-800 pt-1">Address</h4>
            {text(c, i, 'street_1', 'Street 1', 'sm:w-80')}
            {text(c, i, 'street_2', 'Street 2', 'sm:w-80')}
            <div className="flex flex-wrap gap-4">
              {text(c, i, 'city', 'City', 'sm:w-36')}
              {text(c, i, 'state', 'State', 'sm:w-36')}
              {text(c, i, 'zip', 'ZIP', 'sm:w-36')}
            </div>
            {select(c, i, 'country', 'Country', COUNTRIES, 'sm:w-64')}
          </div>
          {canEdit && (
            <button type="button" onClick={() => setRemoving(i)} aria-label="Remove contact" title="Remove" className="p-2 text-gray-500 hover:text-red-600">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
              </svg>
            </button>
          )}
        </div>
      ))}
      {canEdit && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => setDraft([...rows, blank()])} className="text-sm font-semibold text-indigo-700 hover:underline">
            ⊕ Add Contact
          </button>
          {!draft && error && <span className="text-sm text-red-700">{error}</span>}
          {draft && (
            <span className="flex items-center gap-4">
              {error && <span className="text-sm text-red-700">{error}</span>}
              <button type="button" onClick={cancel} className="text-sm font-semibold text-gray-600 hover:underline">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </span>
          )}
        </div>
      )}
    </form>
      <ConfirmDialog
        isOpen={removing !== null}
        options={{
          title: 'Delete emergency contact?',
          message: `${(removing !== null && rows[removing]?.name) || 'This contact'} will be removed. This cannot be undone.`,
          confirmText: 'Delete',
          isDangerous: true,
        }}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </>
  );
}
