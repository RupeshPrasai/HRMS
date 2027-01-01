// Training courses and categories. Stored in this browser's localStorage until the backend endpoint exists.

import type { EmployeeFilter } from '@/lib/timeOff';

export const FREQUENCY_UNITS = { once: 'One Time', months: 'Every N months', yearly: 'Every Year' };

export interface Training {
  id: string;
  name: string;
  /** '' for a training outside any category. */
  categoryId: string;
  required: boolean;
  frequency: keyof typeof FREQUENCY_UNITS;
  /** How many months (or years, by `unit`) between repeats, as typed; used when the frequency is 'months'. */
  months: string;
  unit?: 'years' | 'months';
  /** Days from the hire date, as typed; '' for no due date. */
  dueDays: string;
  description: string;
  link?: string;
  /** Assigned employees may mark it complete themselves. */
  selfComplete?: boolean;
  /** Names of the attached files. */
  files?: string[];
  /** Which employees it is required for; empty for all of them. */
  filters?: EmployeeFilter[];
}

export interface TrainingCategory {
  id: string;
  name: string;
}

export interface TrainingData {
  categories: TrainingCategory[];
  trainings: Training[];
}

export const frequencyText = (t: Training) => {
  if (t.frequency !== 'months') return FREQUENCY_UNITS[t.frequency];
  const unit = t.unit ?? 'months';
  const yearly = unit === 'years' ? t.months === '1' : t.months === '12';
  return yearly ? FREQUENCY_UNITS.yearly : `Every ${t.months} ${t.months === '1' ? unit.slice(0, -1) : unit}`;
};

const course = (name: string, categoryId: string, required: boolean, frequency: Training['frequency'], dueDays = '', months = ''): Training => ({
  id: name,
  name,
  categoryId,
  required,
  frequency,
  months,
  dueDays,
  description: '',
});

/** Shown until the first change is saved. */
const DEFAULTS: TrainingData = {
  categories: [
    { id: 'product', name: 'HR System Product Training' },
    { id: 'covid', name: 'COVID-19' },
  ],
  trainings: [
    course('Company Handbook Quiz', '', true, 'once', '14'),
    course('CPR', '', false, 'months', '', '24'),
    course('First Aid', '', false, 'months', '', '24'),
    course('Harassment Training', '', true, 'yearly', '10'),
    course('New Hire Training', '', true, 'once', '14'),
    course('HR System Demo Video', 'product', true, 'once'),
    course('Getting Started with the HR System', 'product', true, 'once', '7'),
    course('Working from home during COVID-19', 'covid', true, 'once', '3'),
  ],
};

const STORAGE_KEY = 'hrms.training';

export function loadTraining(): TrainingData {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as TrainingData) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function saveTraining(data: TrainingData) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/** Details that can be tracked for a completed training, besides its completion date. */
export const TRACKED = { cost: 'Cost', credits: 'Credits', hours: 'Hours', instructor: 'Instructor' };
export type Tracked = Record<keyof typeof TRACKED, boolean>;

const TRACKED_KEY = 'hrms.training.tracked';
const ALL_TRACKED: Tracked = { cost: true, credits: true, hours: true, instructor: true };

export function loadTracked(): Tracked {
  try {
    return { ...ALL_TRACKED, ...JSON.parse(window.localStorage.getItem(TRACKED_KEY) || '{}') };
  } catch {
    return ALL_TRACKED;
  }
}

export function saveTracked(tracked: Tracked) {
  window.localStorage.setItem(TRACKED_KEY, JSON.stringify(tracked));
}

/** How the library tab tells the New Training tab which course was chosen. */
export const PICKED_KEY = 'hrms.training.picked';

export function pickCourse(name: string, description: string, link = '') {
  // The time makes choosing the same course again still count as a change.
  window.localStorage.setItem(PICKED_KEY, JSON.stringify({ name, description, link, at: Date.now() }));
}
