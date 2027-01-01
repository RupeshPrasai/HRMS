import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Agent, SAMPLE_AGENTS } from './data';

interface AgentStore {
  agents: Agent[];
  setAgents: (update: (list: Agent[]) => Agent[]) => void;
}

/** Kept in localStorage until there is an agent backend. */
export const useAgentStore = create<AgentStore>()(
  persist(
    (set) => ({
      agents: SAMPLE_AGENTS,
      setAgents: (update) => set((state) => ({ agents: update(state.agents) })),
    }),
    { name: 'hrms-agents' },
  ),
);
