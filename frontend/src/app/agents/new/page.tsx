'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { agent } from '../data';
import { useAgentStore } from '../store';

const FIELDS = [
  { key: 'name', label: 'Name', placeholder: 'Agent Iris', required: true },
  { key: 'role', label: 'Role', placeholder: 'Recruiter', required: true },
  { key: 'task', label: 'Task', placeholder: 'Resume Screening', required: true },
  { key: 'input', label: 'Input', placeholder: 'applications.zip', required: false },
  { key: 'output', label: 'Output', placeholder: '/hiring/shortlist.xlsx', required: false },
  { key: 'tools', label: 'Tools (separate with commas)', placeholder: 'ResumeParser, SkillMatcher', required: false },
] as const;

type Form = Record<(typeof FIELDS)[number]['key'], string>;

export default function AddAgent() {
  const router = useRouter();
  const { agents, setAgents } = useAgentStore();
  const [form, setForm] = useState<Form>({ name: '', role: '', task: '', input: '', output: '', tools: '' });
  const [error, setError] = useState('');

  const save = (e: FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const role = form.role.trim();
    const task = form.task.trim();
    if (!name || !role || !task) return setError('Name, role and task are required.');

    const added = agent(
      name, role, task, 'Idle', null, '',
      form.input.trim() || '-',
      form.output.trim() || '-',
      form.tools.split(',').map((t) => t.trim()).filter(Boolean),
      [],
    );
    if (agents.some((a) => a.id === added.id)) return setError('An agent with this name already exists.');

    setAgents((list) => [added, ...list]);
    router.push('/agents');
  };

  return (
    <div className="px-8 py-6 max-w-2xl">
      <h1 className="text-[28px] font-extrabold tracking-tight">Add Agent</h1>
      <p className="text-[13px] text-gray-500 mt-1 mb-5">A new agent starts as Idle. Use Restart to set it running.</p>

      <form onSubmit={save} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        {FIELDS.map((f) => (
          <label key={f.key} className="block text-[13px] font-semibold">
            {f.label}
            {f.required && <span className="text-red-600"> *</span>}
            <input
              value={form[f.key]}
              onChange={(e) => { setForm({ ...form, [f.key]: e.target.value }); setError(''); }}
              placeholder={f.placeholder}
              required={f.required}
              className="mt-1 block w-full h-10 px-3 rounded-lg border border-gray-200 bg-white font-normal"
            />
          </label>
        ))}

        {error && <p role="alert" className="text-[13px] text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <Link href="/agents" className="inline-flex items-center h-10 px-4 rounded-lg border border-gray-200 text-[13px] font-semibold hover:bg-gray-50">
            Cancel
          </Link>
          <button type="submit" className="h-10 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[13px] font-semibold">
            Add Agent
          </button>
        </div>
      </form>
    </div>
  );
}
