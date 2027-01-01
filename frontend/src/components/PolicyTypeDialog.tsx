'use client';

import { useState } from 'react';
import { PolicyType } from '@/lib/timeOff';

const CHOICES: { type: PolicyType; title: string; note: string; icon: string }[] = [
  {
    type: 'accrual',
    title: 'It accrues time (traditional)',
    note: 'Time taken by employees is deducted from a balance that accrues on a schedule or is set manually.',
    icon: 'M12 5a8 8 0 1 1-8 8M12 9v4l-3-3M4.6 9.5l.1-.2M7 6.5l.2-.2',
  },
  {
    type: 'flexible',
    title: "It's flexible (unlimited)",
    note: 'There is no balance to deduct from, but I still want time off requests to be approved and tracked.',
    icon: 'M7 3h10M7 21h10M8 3v3l4 6-4 6v3M16 3v3l-4 6 4 6v3',
  },
  {
    type: 'event',
    title: "It's given per event",
    note: 'A fixed number of days each time, such as maternity or mourning leave.',
    icon: 'M7 2v3M17 2v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM12 12v5M9.5 14.5h5',
  },
];

const Icon = ({ path, className }: { path: string; className: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d={path} />
  </svg>
);

/** First step of a new time off policy: what kind it is. */
export default function PolicyTypeDialog({ onClose, onChoose }: { onClose: () => void; onChoose: (type: PolicyType) => void }) {
  const [type, setType] = useState<PolicyType>('accrual');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="New Time Off Policy" className="max-h-full w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h3 className="header-text text-xl font-bold">New Time Off Policy</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-gray-100">
            ✕
          </button>
        </div>

        <div className="space-y-5 px-6 py-6 text-center">
          <div className="header-text mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100">
            <Icon path="M3 20h18M4 10l3 3 12-3c2-.6 2-3-1-2.700l-3 .7-6-4-2 .6 3 5-3 .8-2-1.4z" className="h-6 w-6" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-900">Let&apos;s get this show on the road</h4>
            <p className="mt-1 text-sm text-gray-600">First off, what kind of policy will this be?</p>
          </div>

          <div role="radiogroup" aria-label="Policy kind" className="grid gap-3 text-left sm:grid-cols-2">
            {CHOICES.map((choice) => {
              const selected = type === choice.type;
              return (
                <button
                  key={choice.type}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  autoFocus={selected}
                  // The accrual card goes straight to its setup; the other is selected first.
                  onClick={() => (choice.type === 'accrual' ? onChoose('accrual') : setType(choice.type))}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left ${selected ? 'border-indigo-600 bg-gray-50 ring-1 ring-indigo-600' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${selected ? 'bg-indigo-600 text-white' : 'header-text bg-gray-100'}`}>
                    <Icon path={choice.icon} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="header-text block text-sm font-semibold">{choice.title}</span>
                    <span className="mt-1 block text-xs text-gray-600">{choice.note}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-sm text-gray-600">
            Or,{' '}
            <button type="button" onClick={() => onChoose('manual')} className="header-text font-semibold hover:underline">
              create a Manually Managed Policy
            </button>{' '}
            that doesn&apos;t automatically accrue time.{' '}
            <span title="You adjust balances yourself; nothing is added on a schedule." className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-gray-600 text-[10px] font-bold text-white">
              ?
            </span>
          </p>
        </div>

        <div className="flex items-center justify-end gap-4 border-t border-gray-200 bg-gray-50 px-6 py-4">
          <button type="button" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">
            Cancel
          </button>
          <button type="button" onClick={() => onChoose(type)} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Create Policy
          </button>
        </div>
      </div>
    </div>
  );
}
