import { dayParts, showDate, useCalendarMode } from '@/components/DatePicker';
import { addDays, todayText, WEEKDAYS } from '@/lib/shifts';
import { Day, hours, MARK, marks, STATUS_TONE } from './shared';

interface Props {
  mode: ReturnType<typeof useCalendarMode>[0];
  start: string;
  end: string;
  days: Day[];
}

/** One person's month as a week grid, with a block for each shift of a day. */
export default function MonthCalendar({ mode, start, end, days }: Props) {
  const dates: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) dates.push(d);
  const blanks = new Date(`${start}T00:00:00Z`).getUTCDay();
  const today = todayText();

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 gap-px min-w-[56rem] rounded-lg border border-gray-200 bg-gray-200 overflow-hidden">
          {WEEKDAYS.map((w) => (
            <div key={w} className="bg-gray-50 px-2 py-1.5 text-xs font-semibold text-gray-600">{w}</div>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <div key={`blank-${i}`} className="bg-gray-50" />
          ))}
          {dates.map((date) => (
            <div key={date} title={showDate(mode, date)} className={`min-h-[7rem] space-y-1 p-1.5 ${date > today ? 'bg-gray-50' : 'bg-white'}`}>
              <div className={`text-xs font-bold ${date === today ? 'text-indigo-600' : 'text-gray-500'}`}>
                {dayParts(mode, date).day}
                {date === today && ' · Today'}
              </div>
              {days
                .filter((d) => d.date === date)
                .map((d, i) => {
                  const status = STATUS_TONE[d.status ?? 'UNSCHEDULED'] ?? STATUS_TONE.UNSCHEDULED;
                  return (
                    <div key={i} className={`rounded border-l-4 px-1.5 py-1 text-xs ${status.tone}`}>
                      {d.shift && <div className="font-semibold text-gray-900">{d.shift}</div>}
                      <div className="text-gray-800">
                        {status.label}
                        {d.holiday && `: ${d.holiday}`}
                      </div>
                      {(d.first_in || d.last_out) && (
                        <div className="text-gray-900 whitespace-nowrap">
                          {d.first_in?.slice(0, 5) ?? '—'} – {d.last_out?.slice(0, 5) ?? '—'}
                        </div>
                      )}
                      {d.worked_minutes !== null && d.worked_minutes > 0 && <div className="text-gray-500">{hours(d.worked_minutes)}</div>}
                      <div className="flex flex-wrap gap-0.5">
                        {marks(d).map((m) => (
                          <span key={m.text} className={`rounded px-1 font-semibold ${m.tone}`}>{m.text}</span>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      </div>

      <dl className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-700">
        {Object.values(STATUS_TONE).map((s) => (
          <div key={s.label} className="flex items-center gap-1.5">
            <dt className={`h-3.5 w-3.5 rounded-sm border-l-4 border-y border-r ${s.tone}`} />
            <dd>{s.label}</dd>
          </div>
        ))}
        {Object.values(MARK).map((m) => (
          <div key={m.label} className="flex items-center gap-1.5">
            <dt className={`h-3.5 w-5 rounded-sm ${m.tone}`} />
            <dd>{m.label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
