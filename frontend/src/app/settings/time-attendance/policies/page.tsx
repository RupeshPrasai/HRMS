'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import BreaksTab from './breaks-tab';
import RulesTab from './rules-tab';

const TABS = [
  ['attendance', 'Attendance'],
  ['shift', 'Shift'],
  ['breaks', 'Breaks'],
] as const;
const PATH = '/settings/time-attendance/policies';

export default function PoliciesPage() {
  // Reading the address needs a Suspense boundary for the production build.
  return (
    <Suspense>
      <Policies />
    </Suspense>
  );
}

function Policies() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = TABS.find(([key]) => key === params.get('tab'))?.[0] ?? 'attendance';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-gray-900 tracking-tight">Policies</h2>
        <p className="text-gray-600 mt-1">The attendance, shift and break rules of the company.</p>
      </div>
      <div role="tablist" className="flex gap-1 border-b border-gray-200">
        {TABS.map(([key, title]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => router.replace(`${PATH}?tab=${key}`, { scroll: false })}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-600 hover:text-gray-900'}`}
          >
            {title}
          </button>
        ))}
      </div>
      {/* One form behind the first two tabs, so switching keeps what was typed. */}
      {tab === 'breaks' ? <BreaksTab /> : <RulesTab tab={tab} />}
    </div>
  );
}
