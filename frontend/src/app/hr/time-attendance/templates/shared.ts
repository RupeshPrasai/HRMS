import { ShiftSummary } from '@/lib/shifts';

interface TemplateBreak {
  rule_id: string;
  after_minutes: number;
  length_minutes: number;
  name?: string;
  paid?: boolean;
}

export interface Template {
  id: string;
  name: string;
  type: 'FIXED' | 'SPLIT' | 'FLEXIBLE';
  start_time: string;
  end_time: string;
  second_start_time: string | null;
  second_end_time: string | null;
  min_work_minutes: number | null;
  break_policy_id: string | null;
  early_start_minutes: number | null;
  late_after_minutes: number | null;
  left_early_minutes: number | null;
  stayed_late_minutes: number | null;
  is_active: boolean;
  color: string | null;
  breaks: TemplateBreak[];
  summary: ShiftSummary;
}

export const TYPE_LABEL = { FIXED: 'Fixed', SPLIT: 'Split', FLEXIBLE: 'Flexible' };
