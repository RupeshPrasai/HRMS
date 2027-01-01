'use client';

import { ReactNode, SelectHTMLAttributes, useId, useState } from 'react';
import { FirstAccrualDialog, ReceivedTimeDialog, TransitionDialog } from '@/components/AccrualInfoDialogs';
import {
  Accrual,
  AccrualMilestone,
  BalanceRules,
  CARRYOVER_DATES,
  FIRST_ACCRUAL,
  FREQUENCIES,
  MONTH_DAYS,
  MONTHS,
  PERIODS,
  Period,
  RECEIVED,
  TIMES_PER_YEAR,
  TRANSITION,
  WEEK_DAYS,
  newBalanceRules,
  scheduleText,
} from '@/lib/timeOff';

const box = 'rounded-lg border bg-white text-sm text-gray-900 shadow-sm outline-none focus:ring-2 focus:ring-indigo-600';

// No arrow of our own: the browser, or the chosen Appearance field style, draws one.
const Select = ({ options, className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement> & { options: Record<string, string> }) => (
  <select {...props} className={`${box} border-gray-400 py-2 pl-3 pr-3 disabled:opacity-60 ${className}`}>
    {Object.entries(options).map(([value, label]) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </select>
);

/** Required number box that turns red, with its label, once left or submitted empty (or straight away with `flag`). */
function NumberInput({ value, onChange, label, suffix, aria, flag = false }: { flag?: boolean; value: string; onChange: (value: string) => void; label?: string; suffix?: ReactNode; aria?: string }) {
  const [checked, setChecked] = useState(flag);
  const bad = checked && value === '';
  const input = (
    <input
      type="number"
      min={0}
      step="any"
      required
      aria-label={label ?? aria}
      aria-invalid={bad}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => setChecked(true)}
      onInvalid={() => setChecked(true)}
      className={`${box} w-20 px-3 py-2 ${bad ? '!border-red-600' : 'border-gray-400'}`}
    />
  );
  if (!label)
    return (
      <>
        {input}
        {suffix}
      </>
    );
  return (
    <div>
      <p className={`mb-1 flex items-center gap-2 text-sm ${bad ? 'text-red-600' : 'text-gray-900'}`}>
        {bad && (
          <span aria-hidden className="flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
            !
          </span>
        )}
        {label}*
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {input}
        {suffix}
      </div>
    </div>
  );
}

function YesNo({ question, value, onChange, no, yes, name, children }: { question: ReactNode; value: boolean; onChange: (value: boolean) => void; no: string; yes: string; name: string; children?: ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm text-gray-900">{question}</legend>
      {[false, true].map((option) => (
        <label key={String(option)} className={`flex items-center gap-2 text-sm text-gray-900 ${value === option ? 'font-semibold' : ''}`}>
          <input
            type="radio"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
            className="h-4 w-4 appearance-none rounded-full border border-gray-400 bg-gray-100 checked:border-[5px] checked:border-indigo-600 checked:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          />
          {option ? yes : no}
        </label>
      ))}
      {value && children && <div className="ml-6 pt-1">{children}</div>}
    </fieldset>
  );
}

/** "?" with a dark bubble above it on hover or keyboard focus. */
function Help({ text }: { text: string }) {
  const id = useId();
  return (
    <span tabIndex={0} aria-label="Help" aria-describedby={id} className="group relative inline-flex h-4 w-4 shrink-0 cursor-help items-center justify-center rounded-full bg-gray-600 text-[10px] font-bold text-white">
      ?
      <span id={id} role="tooltip" className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-2 w-72 -translate-x-1/2 rounded-lg bg-black px-4 py-3 text-center text-sm font-semibold leading-snug text-[#fff] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100">
        {text}
      </span>
    </span>
  );
}

/** "?" that opens a fuller explanation. */
const InfoButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" aria-label={label} aria-haspopup="dialog" onClick={onClick} className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gray-600 text-[10px] font-bold text-white">
    ?
  </button>
);

const ICONS = {
  calendar: <path d="M7 2v3M17 2v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" />,
  swap: <path d="M4 8h15l-4-4M20 16H5l4 4" />,
  tools: <path d="M5 5l14 14M19 5L5 19M4 8l4-4M16 20l4-4" />,
};

const Card = ({ icon, title, children }: { icon: keyof typeof ICONS; title: string; children: ReactNode }) => (
  <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    <div className="mb-4 flex items-center gap-3">
      <span className="header-text flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {ICONS[icon]}
        </svg>
      </span>
      <h2 className="header-text text-xl font-bold">{title}</h2>
    </div>
    {children}
  </section>
);

function BalanceQuestions({ rules, unit, name, onChange }: { rules: BalanceRules; unit: string; name: string; onChange: (changes: Partial<BalanceRules>) => void }) {
  return (
    <>
      <YesNo
        name={`${name}-cap`}
        question="Is there a cap on the balance an employee can accrue?"
        value={rules.hasMaxBalance}
        onChange={(hasMaxBalance) => onChange({ hasMaxBalance })}
        no="No, they will continue to accrue time, regardless of balance"
        yes="Yes, they stop accruing at a certain balance"
      >
        <NumberInput label="Stop accruing time when an employee hits a balance of..." value={rules.maxBalance} onChange={(maxBalance) => onChange({ maxBalance })} suffix={<span className="text-xs text-gray-600">{unit}</span>} />
      </YesNo>
      <YesNo
        name={`${name}-carryover`}
        question="Can unused time off be carried over after the carryover date? (You'll set this date below)"
        value={rules.hasCarryover}
        onChange={(hasCarryover) => onChange({ hasCarryover })}
        no="No, it's “use it or lose it”"
        yes="Yes, time can be carried over"
      >
        <p className="mb-1 text-sm text-gray-900">How much time can be carried over?</p>
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="How much can be carried over" options={{ upto: 'Up to...', all: 'Unlimited' }} value={rules.carryoverType} onChange={(e) => onChange({ carryoverType: e.target.value as BalanceRules['carryoverType'] })} />
          {rules.carryoverType === 'upto' && <NumberInput aria="Most that can be carried over" value={rules.carryover} onChange={(carryover) => onChange({ carryover })} suffix={<span className="text-xs text-gray-600">{unit}</span>} />}
        </div>
      </YesNo>
    </>
  );
}

function YearlyTotal({ amount, unit, frequency }: { amount: string; unit: string; frequency: Accrual['frequency'] }) {
  const times = TIMES_PER_YEAR[frequency];
  if (!times || !(Number(amount) > 0)) return null;
  return (
    <span className="ml-1 flex items-center gap-2">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <path d="M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" />
      </svg>
      <span>
        This comes out to{' '}
        <strong>
          {(Number(amount) * times).toLocaleString('en-US', { maximumFractionDigits: 2 })} {unit}
        </strong>{' '}
        per year
      </span>
    </span>
  );
}

/** Twice a month takes one day from each half of the month. */
const FIRST_HALF = Object.fromEntries(Object.entries(MONTH_DAYS).filter(([day]) => Number(day) <= 15));
const SECOND_HALF = Object.fromEntries(Object.entries(MONTH_DAYS).filter(([day]) => day === 'last' || Number(day) >= 15));

const EXPIRY_UNITS = { days: PERIODS.days, weeks: PERIODS.weeks, months: PERIODS.months };
const CARRYOVER_DAYS = { ...MONTH_DAYS, last: 'Last' };
const weekDays = Object.fromEntries(WEEK_DAYS.map((day) => [day, day]));

/** Accrual Setup step: schedule with milestones, carryover rules and fine-tuning. */
export default function AccrualSetup({
  accrual,
  onChange,
  locked = false,
  onUnlock,
}: {
  accrual: Accrual;
  onChange: (changes: Partial<Accrual>) => void;
  /** Settings can be read but not changed until unlocked. */
  locked?: boolean;
  onUnlock?: () => void;
}) {
  const { unit, frequency, milestones } = accrual;
  const [showFirstAccrual, setShowFirstAccrual] = useState(false);
  const [showReceived, setShowReceived] = useState(false);
  const [showTransition, setShowTransition] = useState(false);
  const setMilestone = (index: number, changes: Partial<AccrualMilestone>) => onChange({ milestones: milestones.map((m, i) => (i === index ? { ...m, ...changes } : m)) });

  const monthDay = (label: string, key: 'firstDay' | 'secondDay', days: Record<string, string>) => <Select aria-label={label} options={days} value={accrual[key]} onChange={(e) => onChange({ [key]: e.target.value })} />;

  const period = (label: string, value: Period, change: (value: Period) => void) => <Select aria-label={label} className="w-32" options={PERIODS} value={value} onChange={(e) => change(e.target.value as Period)} />;

  return (
    <>
      <Card icon="calendar" title="Accrual Schedule">
        {locked && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-400 bg-gray-50 px-4 py-3">
            <div className="flex gap-3 text-sm text-gray-900">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden>
                <path d="M7 10V7a5 5 0 0110 0v3h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1zm2 0h6V7a3 3 0 00-6 0z" />
              </svg>
              <div>
                <p className="font-semibold">This Accrual Schedule Has Started</p>
                <p>You can make changes, but it may affect employee time off balances.</p>
              </div>
            </div>
            <button type="button" onClick={onUnlock} className="rounded-full border border-gray-400 bg-white px-5 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100">
              Edit Schedule
            </button>
          </div>
        )}
        <fieldset disabled={locked} className="min-w-0 disabled:opacity-60">
        <div className="ml-4 space-y-5 border-l-2 border-gray-300 pl-6">
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 py-2 pb-6 text-sm text-gray-900">
            <span>Employees accrue</span>
            <NumberInput aria="Amount accrued" value={accrual.amount} onChange={(amount) => onChange({ amount })} />
            <span>{unit}</span>
            <Select aria-label="How often" className="w-48" options={FREQUENCIES} value={frequency} onChange={(e) => {
              const next = e.target.value as Accrual['frequency'];
              // A day picked for Monthly may be too late to be the first of two.
              onChange({ frequency: next, ...(next === 'twiceMonthly' && !(accrual.firstDay in FIRST_HALF) && { firstDay: '1' }) });
            }} />
            {frequency === 'daysWorked' && (
              <>
                <span>for every</span>
                <NumberInput aria="Days worked" value={accrual.workedDays} onChange={(workedDays) => onChange({ workedDays })} />
                <span>days worked</span>
              </>
            )}
            {(frequency === 'weekly' || frequency === 'fortnightly') && (
              <>
                <span>on</span>
                <Select aria-label="Day of the week" options={weekDays} value={accrual.weekDay} onChange={(e) => onChange({ weekDay: e.target.value })} />
              </>
            )}
            {(frequency === 'twiceMonthly' || frequency === 'monthly') && (
              <>
                <span>on the</span>
                {monthDay('Day of the month', 'firstDay', frequency === 'monthly' ? MONTH_DAYS : FIRST_HALF)}
              </>
            )}
            {frequency === 'twiceMonthly' && (
              <>
                <span>and</span>
                {monthDay('Second day of the month', 'secondDay', SECOND_HALF)}
              </>
            )}
            <YearlyTotal amount={accrual.amount} unit={unit} frequency={frequency} />
          </div>

          <p className="text-sm text-gray-900">Accrual Options</p>
          <YesNo
            name="waiting"
            question="Is there a waiting period before new employees begin accruing time?"
            value={accrual.hasWaitingPeriod}
            onChange={(hasWaitingPeriod) => onChange({ hasWaitingPeriod })}
            no="No, they begin accruing time immediately on hire"
            yes="Yes, there is a waiting period"
          >
            <NumberInput
              label="Employees start accruing time..."
              value={accrual.waitingDays}
              onChange={(waitingDays) => onChange({ waitingDays })}
              suffix={
                <>
                  {period('Waiting period unit', accrual.waitingUnit, (waitingUnit) => onChange({ waitingUnit }))}
                  <span className="text-xs text-gray-600">after hire date</span>
                </>
              }
            />
          </YesNo>
          <BalanceQuestions name="start" unit={unit} rules={accrual} onChange={onChange} />
        </div>

        {milestones.map((milestone, i) => (
          <div key={i} className="mt-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="header-text flex items-center gap-3 text-sm font-semibold">
                <span className="ml-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-xs text-white">{i + 1}</span>
                Milestone {i + 1}
              </h3>
              <button type="button" onClick={() => onChange({ milestones: milestones.filter((_, j) => j !== i) })} className="flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                </svg>
                Remove Milestone
              </button>
            </div>
            <div className="ml-4 space-y-5 border-l-2 border-gray-300 pl-6 pt-3">
              <div className="border-b border-gray-200 pb-6">
                <NumberInput
                  flag
                  label="Employees reach this Milestone..."
                  value={milestone.after}
                  onChange={(after) => setMilestone(i, { after })}
                  suffix={
                    <>
                      {period('Milestone unit', milestone.afterUnit, (afterUnit) => setMilestone(i, { afterUnit }))}
                      <span className="text-xs text-gray-600">after hire date</span>
                    </>
                  }
                />
              </div>
              <p className="text-sm text-gray-900">Accrual Options</p>
              <div className="flex flex-wrap items-center gap-2 text-sm text-gray-900">
                <span>Employees accrue</span>
                <NumberInput aria={`Amount accrued at milestone ${i + 1}`} value={milestone.amount} onChange={(amount) => setMilestone(i, { amount })} />
                <span>
                  {unit} {scheduleText(accrual)}.
                </span>
                <YearlyTotal amount={milestone.amount} unit={unit} frequency={frequency} />
              </div>
              <BalanceQuestions name={`milestone-${i}`} unit={unit} rules={milestone} onChange={(changes) => setMilestone(i, changes)} />
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => onChange({ milestones: [...milestones, { ...newBalanceRules(), after: '', afterUnit: 'days', amount: '' }] })}
          className="ml-1 mt-4 flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline"
        >
          <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-700 text-base leading-none text-white">
            +
          </span>
          {milestones.length ? 'Add Another Milestone' : 'Add Milestone'}
        </button>
        </fieldset>
      </Card>

      <Card icon="swap" title="Carryover Rules">
        <fieldset disabled={locked} className="min-w-0 space-y-5 disabled:opacity-60">
          <div>
            <p className="mb-1 text-sm text-gray-900">What should the carryover date be?</p>
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Carryover date" className="w-56" options={CARRYOVER_DATES} value={accrual.carryoverDate} onChange={(e) => onChange({ carryoverDate: e.target.value as Accrual['carryoverDate'] })} />
              {accrual.carryoverDate === 'other' && (
                <>
                  <span className="text-sm text-gray-900">on the</span>
                  <Select aria-label="Carryover day" className="w-24" options={CARRYOVER_DAYS} value={accrual.carryoverDay} onChange={(e) => onChange({ carryoverDay: e.target.value })} />
                  <span className="text-sm text-gray-900">day of</span>
                  <Select
                    aria-label="Carryover month"
                    className="w-36"
                    options={Object.fromEntries(MONTHS.map((m) => [m, m]))}
                    value={accrual.carryoverMonth}
                    onChange={(e) => onChange({ carryoverMonth: e.target.value })}
                  />
                </>
              )}
            </div>
          </div>
          {(accrual.hasCarryover || milestones.some((m) => m.hasCarryover)) && (
            <YesNo
              name="expires"
              question={
                <span className="flex items-center gap-2">
                  Does the carryover amount expire? <Help text={`E.g. An employee carries over 21 ${unit} of time off, but they must be used within 3 months`} />
                </span>
              }
              value={accrual.carryoverExpires}
              onChange={(carryoverExpires) => onChange({ carryoverExpires })}
              no="No, it never expires"
              yes="Yes, it expires after a period of time"
            >
              <div className="flex flex-wrap items-center gap-2">
                <NumberInput aria="Carried over time expires after" value={accrual.expiresAfter} onChange={(expiresAfter) => onChange({ expiresAfter })} />
                <Select aria-label="Expiry unit" className="w-48" options={EXPIRY_UNITS} value={accrual.expiresUnit} onChange={(e) => onChange({ expiresUnit: e.target.value as Period })} />
              </div>
            </YesNo>
          )}
          <div className="flex items-center gap-2">
            <label className={`flex items-center gap-2 text-sm text-gray-900 ${accrual.resetNegative ? 'font-semibold' : ''}`}>
              <input type="checkbox" checked={accrual.resetNegative} onChange={(e) => onChange({ resetNegative: e.target.checked })} className="h-4 w-4 accent-indigo-600" />
              Reset negative balances to 0 {unit} on carryover date
            </label>
            <Help text={`E.g. An employee has -16 time off ${unit} as of Dec 31st, but on Jan 1st, their negative ${unit} will be forgiven and reset to 0.`} />
          </div>
          <label className={`flex items-center gap-2 text-sm text-gray-900 ${accrual.encashOnExit ? 'font-semibold' : ''}`}>
            <input type="checkbox" checked={accrual.encashOnExit} onChange={(e) => onChange({ encashOnExit: e.target.checked })} className="h-4 w-4 accent-indigo-600" />
            Pay out the unused balance when an employee leaves the company
          </label>
        </fieldset>
      </Card>

      <Card icon="tools" title="Some Fine-tuning">
        <div className="space-y-5">
          <div>
            <p className="mb-1 text-sm text-gray-900">Employees&apos; first accrual should be...</p>
            <div className="flex items-center gap-2">
              <Select disabled={locked} aria-label="First accrual" className="w-80" options={FIRST_ACCRUAL} value={accrual.firstAccrual} onChange={(e) => onChange({ firstAccrual: e.target.value as Accrual['firstAccrual'] })} />
              <InfoButton label="First accrual details" onClick={() => setShowFirstAccrual(true)} />
              {showFirstAccrual && <FirstAccrualDialog onClose={() => setShowFirstAccrual(false)} />}
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm text-gray-900">Employees receive accrued time...</p>
            <div className="flex items-center gap-2">
              <Select disabled={locked} aria-label="When time is received" className="w-80" options={RECEIVED} value={accrual.received} onChange={(e) => onChange({ received: e.target.value as Accrual['received'] })} />
              <InfoButton label="When time is received" onClick={() => setShowReceived(true)} />
              {showReceived && <ReceivedTimeDialog onClose={() => setShowReceived(false)} />}
            </div>
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm text-gray-900">
            Require a document for leave longer than
            <input
              type="number"
              min={0}
              step="any"
              disabled={locked}
              value={accrual.documentAfter}
              onChange={(e) => onChange({ documentAfter: e.target.value })}
              className={`${box} w-20 border-gray-400 px-3 py-2 disabled:opacity-60`}
            />
            days in a row <span className="text-xs text-gray-600">(leave empty if never)</span>
          </label>
          {milestones.length > 0 && (
            <div>
              <p className="mb-1 text-sm text-gray-900">Transition employees to new Milestones...</p>
              <div className="flex items-center gap-2">
                <Select disabled={locked} aria-label="Milestone transition" className="w-80" options={TRANSITION} value={accrual.transition} onChange={(e) => onChange({ transition: e.target.value as Accrual['transition'] })} />
                <InfoButton label="Milestone transition timing" onClick={() => setShowTransition(true)} />
                {showTransition && <TransitionDialog onClose={() => setShowTransition(false)} />}
              </div>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
