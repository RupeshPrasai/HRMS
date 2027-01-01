'use client';

import { useEffect, useState } from 'react';

export interface OrgPerson {
  id: string;
  name: string;
  title: string;
  department: string;
  managerId: string | null;
}

// Reporting tree. Anyone whose manager is not in the list starts a tree of their own.
export default function OrgChart({ people, focusId, onOpen }: { people: OrgPerson[]; focusId?: string; onOpen?: (id: string) => void }) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (focusId) document.getElementById(`org-${focusId}`)?.scrollIntoView({ block: 'center' });
  }, [focusId]);
  const sorted = [...people].sort((a, b) => a.name.localeCompare(b.name));
  const byId = new Map(sorted.map((p) => [p.id, p]));
  const reports = new Map<string, OrgPerson[]>();
  sorted.forEach((p) => {
    if (p.managerId && byId.has(p.managerId)) reports.set(p.managerId, [...(reports.get(p.managerId) || []), p]);
  });

  const roots = sorted.filter((p) => !p.managerId || !byId.has(p.managerId));
  const reached = new Set<string>();
  const walk = (p: OrgPerson) => {
    if (reached.has(p.id)) return;
    reached.add(p.id);
    (reports.get(p.id) || []).forEach(walk);
  };
  roots.forEach(walk);
  // People who report to each other in a loop have no top person; start a tree at one of them.
  sorted.forEach((p) => {
    if (!reached.has(p.id)) {
      roots.push(p);
      walk(p);
    }
  });

  const toggle = (id: string) =>
    setClosed((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const node = (p: OrgPerson, above: Set<string>) => {
    const path = new Set(above).add(p.id);
    const team = (reports.get(p.id) || []).filter((r) => !path.has(r.id) && !roots.includes(r));
    const open = !closed.has(p.id);
    return (
      <li key={p.id}>
        <div
          id={`org-${p.id}`}
          onDoubleClick={(event) => {
            if (!(event.target as HTMLElement).closest('button')) onOpen?.(p.id);
          }}
          className={`inline-flex items-center gap-3 my-1 px-4 py-2.5 rounded-xl border bg-white min-w-[260px] ${p.id === focusId ? 'border-indigo-600 ring-2 ring-indigo-600' : 'border-gray-200'}`}
        >
          <div className="flex-1">
            <p className="text-sm font-semibold text-indigo-700">{p.name}</p>
            <p className="text-xs text-gray-500">{[p.title, p.department].filter(Boolean).join(', ')}</p>
          </div>
          {team.length > 0 && (
            <button
              type="button"
              onClick={() => toggle(p.id)}
              aria-expanded={open}
              aria-label={`${open ? 'Hide' : 'Show'} reports of ${p.name}`}
              className="px-2 py-1 rounded-md bg-indigo-100 text-indigo-800 text-xs font-semibold"
            >
              {team.length} {open ? '−' : '+'}
            </button>
          )}
        </div>
        {open && team.length > 0 && <ul className="ml-6 pl-5 border-l border-gray-300">{team.map((r) => node(r, path))}</ul>}
      </li>
    );
  };

  if (people.length === 0) return <p className="text-center text-gray-500 text-sm py-10">No employees to show.</p>;
  return <ul>{roots.map((p) => node(p, new Set()))}</ul>;
}
