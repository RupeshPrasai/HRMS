'use client';

import { TimeOffPolicy } from '@/lib/timeOff';

export default function PolicyHistoryDialog({ policy, onClose }: { policy: TimeOffPolicy; onClose: () => void }) {
  const entries = [...(policy.history ?? [])].reverse();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Policy Edit History" className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h3 className="header-text text-xl font-bold">Policy Edit History</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-gray-100">
            ✕
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-4">
          <p className="mb-3 font-semibold text-gray-900">{policy.name}</p>
          {entries.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-600">No changes have been recorded for this policy yet.</p>
          ) : (
            <ul className="divide-y divide-gray-200 text-sm">
              {entries.map((entry, i) => (
                <li key={i} className="flex justify-between gap-4 py-2.5">
                  <span className="text-gray-900">{entry.action}</span>
                  <time dateTime={entry.at} className="shrink-0 text-gray-600">
                    {new Date(entry.at).toLocaleString()}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-6 py-4">
          <button type="button" autoFocus onClick={onClose} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
