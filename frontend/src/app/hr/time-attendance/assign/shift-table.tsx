import { Rotation, todayText, WEEKDAYS } from '@/lib/shifts';
import DataTable from '@/components/DataTable';
import { Badge, fallbackBadge } from './codes';
import { Assignment } from './shared';

export interface Shift {
  id: string;
  name: string;
  type: 'FIXED' | 'SPLIT' | 'FLEXIBLE';
  start_time: string;
  end_time: string;
  second_start_time: string | null;
  second_end_time: string | null;
  is_active: boolean;
  color: string | null;
  breaks: { name?: string; length_minutes: number; paid?: boolean }[];
}

export const timesOf = (s: { start_time: string; end_time: string; second_start_time: string | null; second_end_time: string | null }) =>
  `${s.start_time}–${s.end_time}${s.second_start_time ? `, ${s.second_start_time}–${s.second_end_time}` : ''}`;

interface Props {
  shifts: Shift[];
  badges: Map<string, Badge>;
  assignments: Assignment[];
  rotations: Rotation[];
}

/**
 * The legend and setup of each shift. A template has the same hours whatever the day, so the
 * weekdays come from the assignments that use it.
 */
export default function ShiftTable({ shifts, badges, assignments, rotations }: Props) {
  const today = todayText();
  const live = assignments.filter((a) => !a.end_date || a.end_date >= today);
  const weekdaysOf = (id: string) => new Set(live.filter((a) => a.template_id === id).flatMap((a) => a.weekdays));
  const rotationsOf = (id: string) => rotations.filter((r) => r.is_active && r.days.includes(id)).map((r) => r.name);

  return (
    <div className="space-y-2">
      <h3 className="text-lg font-bold text-gray-900">Shifts</h3>
      <DataTable
        rows={shifts.filter((s) => s.is_active)}
        rowKey={(s) => s.id}
        empty="No active shifts."
        columns={[
          {
            header: 'Legend',
            cell: (s) => {
              const b = badges.get(s.id) ?? fallbackBadge(s.id, s.name);
              return <span style={b.style} className="inline-block min-w-[2.5rem] rounded px-2 py-1 text-center text-xs font-bold">{b.code}</span>;
            },
          },
          {
            header: 'Shift',
            sortValue: (s) => s.name,
            cell: (s) => (
              <>
                <div className="font-semibold text-gray-900">{s.name}</div>
                <div className="text-xs text-gray-500">
                  {s.breaks.length ? s.breaks.map((b) => `${b.name} ${b.length_minutes} min ${b.paid ? 'paid' : 'unpaid'}`).join(', ') : 'No breaks'}
                </div>
                {rotationsOf(s.id).length > 0 && (
                  <div className="text-xs text-indigo-700">
                    {timesOf(s)} in rotation: {rotationsOf(s.id).join(', ')}
                  </div>
                )}
              </>
            ),
          },
          ...WEEKDAYS.map((day, i) => ({
            header: day,
            className: 'whitespace-nowrap',
            cell: (s: Shift) => (weekdaysOf(s.id).has(i) ? timesOf(s) : <span className="text-gray-400">—</span>),
          })),
        ]}
      />
      <p className="text-xs text-gray-500">
        A dash means no assignment puts anyone on the shift on that weekday. Rotations follow their own cycle, not weekdays.
      </p>
    </div>
  );
}
