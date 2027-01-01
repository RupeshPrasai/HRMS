'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import { Agent, AgentStatus } from './data';
import { useAgentStore } from './store';

const ICONS = {
  pause: 'M9 5v14M15 5v14',
  play: 'M7 5l12 7-12 7z',
  restart: 'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  search: 'M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 110-15 7.5 7.5 0 010 15z',
  close: 'M6 6l12 12M18 6L6 18',
  bot: 'M5 9h14v10H5zM12 9V5M9 13h.01M15 13h.01M9 16h6M2 13v3M22 13v3',
  hourglass: 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9',
  alert: 'M12 4l9 16H3zM12 10v4M12 17h.01',
};

function Icon({ name, className = 'w-4 h-4' }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const STATUS_STYLES: Record<AgentStatus, { box: string; dot: string }> = {
  Running: { box: 'bg-green-50 border-green-200 text-green-800', dot: 'bg-green-500' },
  Paused: { box: 'bg-amber-50 border-amber-200 text-amber-800', dot: 'bg-amber-500' },
  Error: { box: 'bg-red-50 border-red-200 text-red-700', dot: 'bg-red-500' },
  Idle: { box: 'bg-gray-50 border-gray-200 text-gray-600', dot: 'bg-gray-400' },
};

function StatusBadge({ status }: { status: AgentStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[12px] font-semibold ${s.box}`}>
      <span className={`w-2 h-2 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

const CARD = 'bg-white rounded-2xl border border-gray-200 shadow-sm';
const BUTTON = 'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-gray-200 bg-white text-[13px] font-semibold hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition';
const HEADING = 'text-[16px] font-bold mb-4';

export default function AgentDashboard() {
  const { agents, setAgents } = useAgentStore();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AgentStatus | 'All'>('All');
  const [checked, setChecked] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(0);
  const dialog = useConfirmDialog();

  const q = query.trim().toLowerCase();
  const filtered = agents.filter(
    (a) => (statusFilter === 'All' || a.status === statusFilter) && `${a.name} ${a.role} ${a.task}`.toLowerCase().includes(q),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const allChecked = rows.length > 0 && rows.every((a) => checked.includes(a.id));
  const open = agents.find((a) => a.id === openId) ?? null;

  const running = agents.filter((a) => a.status === 'Running').length;
  const errors = agents.filter((a) => a.status === 'Error').length;

  const setStatus = (ids: string[], from: AgentStatus[], to: AgentStatus) =>
    setAgents((list) => list.map((a) => (ids.includes(a.id) && from.includes(a.status) ? { ...a, status: to } : a)));
  const pause = (ids: string[]) => setStatus(ids, ['Running'], 'Paused');
  const resume = (ids: string[]) => setStatus(ids, ['Paused'], 'Running');
  const restart = (ids: string[]) => setStatus(ids, ['Running', 'Paused', 'Error', 'Idle'], 'Running');

  const remove = (ids: string[]) => {
    const names = agents.filter((a) => ids.includes(a.id)).map((a) => a.name);
    dialog.confirm(
      { title: 'Delete agents', message: 'These agents will be removed from the list.', confirmText: 'Delete', isDangerous: true, items: names },
      () => {
        setAgents((list) => list.filter((a) => !ids.includes(a.id)));
        setChecked((list) => list.filter((id) => !ids.includes(id)));
        setOpenId((id) => (id && ids.includes(id) ? null : id));
      },
    );
  };

  const toggle = (id: string) => setChecked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  const toggleAll = () =>
    setChecked((list) => {
      const ids = rows.map((a) => a.id);
      return allChecked ? list.filter((id) => !ids.includes(id)) : Array.from(new Set([...list, ...ids]));
    });

  const kpis = [
    { label: 'Active Agents', value: `${running} / ${agents.length}`, icon: 'bot' as const },
    { label: 'Avg Task Time', value: '2m 37s', icon: 'hourglass' as const },
    { label: 'Errors', value: String(errors), icon: 'alert' as const },
  ];

  return (
    <div className="px-8 py-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight">All Agents</h1>
          <p className="text-[13px] text-gray-500 mt-1">Sample data. Changes are saved in this browser only.</p>
        </div>
        <Link href="/agents/new" className="inline-flex items-center h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[13px] font-semibold">
          + Add Agent
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {kpis.map((k) => (
          <div key={k.label} className={`${CARD} p-5`}>
            <div className="flex items-center gap-3 text-[14px] text-gray-600">
              <span className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Icon name={k.icon} className="w-5 h-5" />
              </span>
              {k.label}
            </div>
            <p className="text-[28px] font-extrabold mt-3">{k.value}</p>
          </div>
        ))}
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex gap-2">
            <button className={BUTTON} disabled={!checked.length} onClick={() => pause(checked)} title="Pause selected" aria-label="Pause selected">
              <Icon name="pause" />
            </button>
            <button className={BUTTON} disabled={!checked.length} onClick={() => restart(checked)} title="Restart selected" aria-label="Restart selected">
              <Icon name="restart" />
            </button>
            <button className={`${BUTTON} text-red-600`} disabled={!checked.length} onClick={() => remove(checked)} title="Delete selected" aria-label="Delete selected">
              <Icon name="trash" />
            </button>
          </div>
          <div className="flex gap-3">
            <label className="relative">
              <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(0); }}
                placeholder="Search"
                aria-label="Search agents"
                className="h-10 w-64 pl-9 pr-3 rounded-lg border border-gray-200 bg-white text-[13px]"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as AgentStatus | 'All'); setPage(0); }}
              aria-label="Filter by status"
              className="h-10 px-3 rounded-lg border border-gray-200 bg-white text-[13px]"
            >
              <option value="All">All statuses</option>
              {Object.keys(STATUS_STYLES).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-gray-50 text-[12px] uppercase text-gray-500">
              <tr>
                <th className="w-12 px-4 py-3">
                  <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Select all on this page" />
                </th>
                {['Name', 'Role', 'Task', 'Status', 'Confidence', 'Last input'].map((h) => (
                  <th key={h} className="px-3 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className={`border-t border-gray-100 ${checked.includes(a.id) || openId === a.id ? 'bg-indigo-50' : ''}`}>
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={checked.includes(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.name}`} />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <button className="font-semibold text-indigo-600 hover:underline" onClick={() => setOpenId(a.id)}>{a.name}</button>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">{a.role}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{a.task}</td>
                  <td className="px-3 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-3 py-3">{a.confidence === null ? '-' : `${a.confidence}%`}</td>
                  <td className="px-3 py-3 max-w-[240px] truncate text-gray-500">{a.lastInput || '-'}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-500">No agents match.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 text-[13px]">
          <label className="flex items-center gap-2">
            Showing
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
              className="h-9 px-2 rounded-lg border border-gray-200 bg-white"
            >
              {[5, 10, 25].map((n) => <option key={n}>{n}</option>)}
            </select>
            items per page
          </label>
          <div className="flex items-center gap-3">
            <button className={BUTTON} disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span>Page {currentPage + 1} of {pageCount}</span>
            <button className={BUTTON} disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      </div>

      {open && (
        <AgentPanel
          agent={open}
          onClose={() => setOpenId(null)}
          onPause={() => pause([open.id])}
          onResume={() => resume([open.id])}
          onRestart={() => restart([open.id])}
          onDelete={() => remove([open.id])}
        />
      )}

      <ConfirmDialog isOpen={dialog.isOpen} options={dialog.options} onConfirm={dialog.handleConfirm} onCancel={dialog.handleCancel} />
    </div>
  );
}

function AgentPanel({ agent, onClose, onPause, onResume, onRestart, onDelete }: {
  agent: Agent;
  onClose: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onDelete: () => void;
}) {
  const paused = agent.status === 'Paused';
  return (
    <aside className="fixed inset-y-0 right-0 z-40 w-[440px] max-w-full overflow-y-auto bg-white border-l border-gray-200 shadow-2xl p-6" aria-label={`${agent.name} details`}>
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700" aria-label="Close">
        <Icon name="close" className="w-5 h-5" />
      </button>

      <div className="flex items-center justify-center gap-3 mt-4">
        <h2 className="text-[26px] font-extrabold">{agent.name}</h2>
        <StatusBadge status={agent.status} />
      </div>
      <div className="flex justify-center gap-3 mt-4 pb-5 border-b border-gray-200">
        <button className={BUTTON} onClick={paused ? onResume : onPause} disabled={!paused && agent.status !== 'Running'}>
          {paused ? 'Resume' : 'Pause'} <Icon name={paused ? 'play' : 'pause'} />
        </button>
        <button className={BUTTON} onClick={onRestart}>Restart <Icon name="restart" /></button>
        <button className={`${BUTTON} text-red-600`} onClick={onDelete}>Delete <Icon name="trash" /></button>
      </div>

      <section className="py-5 border-b border-gray-200">
        <h3 className={HEADING}>Task Overview</h3>
        <dl className="space-y-3 text-[13px]">
          {[['Task', agent.task], ['Input', agent.input], ['Output', agent.output], ['Started', agent.started]].map(([term, value]) => (
            <div key={term} className="flex justify-between gap-4">
              <dt className="text-[12px] font-semibold uppercase text-gray-500">{term}</dt>
              <dd className="text-right break-all">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="py-5 border-b border-gray-200">
        <h3 className={HEADING}>Agent Memory Snapshot</h3>
        <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-[13px]">
          <p className="text-[12px] font-semibold uppercase text-gray-500 mb-2">Last input</p>
          {agent.lastInput ? `“${agent.lastInput}”` : 'Nothing yet.'}
        </div>
        <p className="text-[12px] font-semibold uppercase text-gray-500 mt-4 mb-2">Tools used</p>
        <div className="flex flex-wrap gap-2 text-[12px]">
          {agent.tools.length
            ? agent.tools.map((t) => <span key={t} className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 font-medium">{t}</span>)
            : <span className="text-gray-500">None</span>}
        </div>
      </section>

      <section className="py-5">
        <h3 className={HEADING}>Reasoning Trace</h3>
        {agent.trace.length ? (
          <ol className="ml-2 border-l-2 border-gray-200 space-y-4">
            {agent.trace.map((step) => (
              <li key={step.time} className="relative pl-5 text-[13px]">
                <span className="absolute -left-[6px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-600" />
                <p className="text-gray-500">{step.time}</p>
                <p className="font-mono">{step.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[13px] text-gray-500">No activity yet.</p>
        )}
      </section>
    </aside>
  );
}
