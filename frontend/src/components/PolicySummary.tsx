import { CalendarHeart } from '@/components/CategoryGlyph';
import { Accrual, BalanceRules, MONTH_DAYS, scheduleText } from '@/lib/timeOff';

/** "1 year", "30 days" */
const span = (count: string, unit: string) => `${count} ${Number(count) === 1 ? unit.slice(0, -1) : unit}`;

const carryoverDay = (a: Accrual) => {
  if (a.carryoverDate === 'january') return 'January 1st';
  if (a.carryoverDate === 'shrawan') return '1st of Shrawan';
  if (a.carryoverDate === 'hire') return 'their hire date anniversary';
  if (a.carryoverDay === 'last') return `the last day of ${a.carryoverMonth}`;
  return `${a.carryoverMonth} ${MONTH_DAYS[a.carryoverDay]}`;
};

/** What happens to the balance, for the starting schedule or one milestone. */
const balanceText = (a: Accrual, rules: BalanceRules) => {
  const date = carryoverDay(a);
  const sentences = [];
  if (rules.hasMaxBalance) sentences.push(`They stop accruing at a balance of ${rules.maxBalance} ${a.unit}.`);
  if (!rules.hasCarryover) sentences.push(`They will lose all time not used by ${date}.`);
  else {
    sentences.push(rules.carryoverType === 'all' ? `All unused time carries over on ${date}.` : `Up to ${rules.carryover} ${a.unit} of unused time carries over on ${date}.`);
    if (a.carryoverExpires) sentences.push(`Carried over time expires after ${span(a.expiresAfter, a.expiresUnit)}.`);
  }
  return sentences.join(' ');
};

const Block = ({ title, amount, a, rules }: { title: string; amount: string; a: Accrual; rules: BalanceRules }) => (
  <div className="border-t border-gray-300 pt-4">
    <h3 className="header-text mb-3 flex items-center gap-2 font-semibold">
      <CalendarHeart />
      {title}
    </h3>
    <p className="text-sm text-gray-900">
      Employees accrue{' '}
      <strong>
        {amount} {a.unit}
      </strong>{' '}
      {scheduleText(a)}. {balanceText(a, rules)}
    </p>
  </div>
);

/** The finished policy, described in sentences. */
export default function PolicySummary({ accrual: a }: { accrual: Accrual }) {
  // Only choices that differ from the usual ones are worth a sentence.
  const notes = [
    a.firstAccrual === 'full' && 'Their first accrual is the full amount for the accrual period.',
    a.received === 'start' && 'Time is received at the start of each accrual period.',
    a.milestones.length > 0 && a.transition === 'periodEnd' && 'Employees move to a new milestone at the end of the accrual period.',
    a.resetNegative && `Negative balances are reset to 0 ${a.unit} on ${carryoverDay(a)}.`,
    a.encashOnExit && 'The unused balance is paid out when they leave the company.',
    a.documentAfter && `A document is required for leave longer than ${a.documentAfter} days in a row.`,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="header-text font-semibold">All set? Let&apos;s make sure everything looks right.</h2>
        <p className="mt-1 text-sm text-gray-900">We love surprises, but not when it comes to time off.</p>
      </div>
      <Block title={a.hasWaitingPeriod && Number(a.waitingDays) ? `Starting ${span(a.waitingDays, a.waitingUnit)} after hire date` : 'Starting on hire date'} amount={a.amount} a={a} rules={a} />
      {a.milestones.map((m, i) => (
        <Block key={i} title={`Milestone ${i + 1}: ${span(m.after, m.afterUnit)} after hire date`} amount={m.amount} a={a} rules={m} />
      ))}
      {notes.length > 0 && <p className="border-t border-gray-300 pt-4 text-sm text-gray-900">{notes.join(' ')}</p>}
    </div>
  );
}
