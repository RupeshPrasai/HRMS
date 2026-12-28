'use client';

import { useState } from 'react';
import { AccessLevelRecord } from '@/lib/accessLevels';

interface Props {
  name: string;
  jobTitle?: string;
  current: AccessLevelRecord;
  levels: AccessLevelRecord[];
  /** Employees who are in no access level. */
  noAccessCount: number;
  onClose: () => void;
  /** null means no access level at all. */
  onUpdate: (levelId: string | null) => void;
}

type Group = 'employee' | 'manager' | 'none';

const groupOf = (level: AccessLevelRecord): Group => (level.type === 'employee' ? 'employee' : 'manager');

function Radio({ checked, onSelect, label, indent }: { checked: boolean; onSelect: () => void; label: string; indent?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-center gap-2 py-1.5 text-sm ${indent ? 'ml-6' : ''} ${checked ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
      <input type="radio" checked={checked} onChange={onSelect} className="h-4 w-4 accent-green-800" />
      {label}
    </label>
  );
}

export default function ManageAccessModal({ name, jobTitle, current, levels, noAccessCount, onClose, onUpdate }: Props) {
  const [group, setGroup] = useState<Group>(groupOf(current));
  const [levelId, setLevelId] = useState(current.id);

  const chooseGroup = (next: Group) => {
    setGroup(next);
    setLevelId(next === groupOf(current) ? current.id : '');
  };

  const changed = group === 'none' || (!!levelId && levelId !== current.id);
  const newName = group === 'none' ? 'No Access' : changed ? levels.find((l) => l.id === levelId)?.name : undefined;

  const groupSection = (key: 'employee' | 'manager', label: string) => {
    const list = levels.filter((l) => groupOf(l) === key);
    return (
      <div>
        <Radio checked={group === key} onSelect={() => chooseGroup(key)} label={label} />
        {group === key && (
          <>
            {list.length === 0 && <p className="ml-6 py-1.5 text-sm text-gray-500">No levels yet.</p>}
            {list.map((l) => (
              <Radio key={l.id} indent checked={levelId === l.id} onSelect={() => setLevelId(l.id)} label={`${l.name} (${l.member_ids.length})`} />
            ))}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 text-left">
      <div role="dialog" aria-label="Manage Access" className="flex max-h-full w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between rounded-t-xl border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h3 className="text-xl font-bold text-green-800">Manage Access</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-gray-100">
            ✕
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto px-6 py-5">
          <div className="flex items-center gap-4 border-b border-gray-200 pb-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-400 text-2xl" aria-hidden>
              👤
            </div>
            <div>
              <div className="text-lg text-gray-900">{name}</div>
              <div className="text-sm text-gray-500">{jobTitle}</div>
            </div>
          </div>

          <div className="border-b border-gray-200 py-5">
            <div className="mb-3 font-semibold text-gray-900">Access Change</div>
            <div className="flex items-center gap-3 text-sm">
              <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-900">{current.name}</span>
              <span aria-hidden>➜</span>
              {newName ? (
                <span className="rounded-full bg-green-50 px-3 py-1 text-green-800">{newName}</span>
              ) : (
                <span className="text-gray-500">Select new access below...</span>
              )}
            </div>
          </div>

          <div className="pt-5">
            {groupSection('employee', 'Employee Access')}
            {groupSection('manager', 'Manager and Custom Access')}
            <Radio checked={group === 'none'} onSelect={() => chooseGroup('none')} label={`No Access (${noAccessCount})`} />
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl border-t border-gray-200 bg-gray-50 px-6 py-4">
          <button type="button" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">
            Cancel
          </button>
          <button
            type="button"
            disabled={!changed}
            onClick={() => onUpdate(group === 'none' ? null : levelId)}
            className="rounded-full bg-green-800 px-5 py-2 text-sm font-semibold text-white hover:bg-green-900 disabled:bg-gray-200 disabled:text-gray-500"
          >
            Update Access
          </button>
        </div>
      </div>
    </div>
  );
}
