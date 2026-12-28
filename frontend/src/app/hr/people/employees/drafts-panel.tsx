'use client';

import Link from 'next/link';

export interface Draft {
  id: string;
  name: string;
  updated_at: string;
  data: Record<string, string>;
}

/** Drafts tab on the employees list: finish a draft later, or delete it. */
export default function DraftsPanel({ drafts, onDelete }: { drafts: Draft[]; onDelete: (id: string) => void }) {
  if (!drafts.length) {
    return <p className="text-center text-gray-500 text-sm py-10">No drafts. Use Draft on the full employee record to save one for later.</p>;
  }
  return (
    <div className="divide-y divide-gray-200">
      {drafts.map((d) => (
        <div key={d.id} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{d.name}</p>
            <p className="text-xs text-gray-500">
              {d.data.job_title || 'No job title yet'} · Saved {new Date(d.updated_at).toLocaleString()}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Link href={`/hr/people/employees/new?draft=${d.id}`} className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700">
              Complete
            </Link>
            <button type="button" onClick={() => onDelete(d.id)} className="px-4 py-1.5 border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50">
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
