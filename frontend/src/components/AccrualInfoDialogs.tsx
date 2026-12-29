'use client';

import { ReactNode, useEffect, useRef } from 'react';

/** A hire half way through the first period, with the part that earns time drawn thick. */
const HireTimeline = ({ full }: { full: boolean }) => (
  <div aria-hidden className="w-72 shrink-0 text-sm text-gray-900">
    <div className="flex items-start gap-3 pl-[123px]">
      <div className="flex flex-col items-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 11a4 4 0 100-8 4 4 0 000 8zM3 21a7 7 0 0114 0M19 8v6M16 11h6" />
          </svg>
        </span>
        <span className="h-7 w-px bg-indigo-600" />
        <span className="border-x-[5px] border-t-[7px] border-x-transparent border-t-indigo-600" />
      </div>
      <p className="leading-snug">New employee hired in the middle of the accrual period</p>
    </div>
    <div className="relative mt-0.5 border-x border-gray-400">
      <div className="flex h-1.5 items-center">
        <span className={`w-1/2 ${full ? 'h-1.5 bg-indigo-600' : 'h-px bg-gray-400'}`} />
        <span className="h-1.5 w-1/2 bg-indigo-600" />
      </div>
      <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full border border-indigo-600 bg-white" />
      <div className="flex items-center gap-1 pt-2">
        <span className="text-[8px] text-gray-600">◀</span>
        <span className="h-px flex-1 bg-gray-400" />
        <span className="px-1">1st Accrual Period</span>
        <span className="h-px flex-1 bg-gray-400" />
        <span className="text-[8px] text-gray-600">▶</span>
      </div>
    </div>
  </div>
);

/** Arrow across one period, with a marker at the end where the time is handed out. */
const GrantTimeline = ({ atEnd }: { atEnd: boolean }) => (
  <div aria-hidden className="w-72 shrink-0 text-sm text-gray-900">
    <div className={`flex items-start gap-3 ${atEnd ? 'flex-row-reverse' : ''}`}>
      <div className={`flex w-10 shrink-0 flex-col items-center ${atEnd ? '-mr-5' : '-ml-5'}`}>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 20a5 5 0 100-10 5 5 0 000 10zM8 13v2h2M11 10V4h4v16h-1M15 8h5v12h-5" />
          </svg>
        </span>
        <span className="h-7 w-px bg-indigo-600" />
        <span className="border-x-[5px] border-t-[7px] border-x-transparent border-t-indigo-600" />
      </div>
      <p className="leading-snug">Employees receive time off at the {atEnd ? 'end' : 'beginning'} of the accrual period</p>
    </div>
    <div className="relative mt-0.5 border-x border-gray-400">
      <div className={`flex h-2.5 items-center ${atEnd ? 'flex-row-reverse' : ''}`}>
        <span className="h-1.5 flex-1 bg-indigo-600" />
        <span className={`border-y-[5px] border-y-transparent ${atEnd ? 'border-r-[10px] border-r-indigo-600' : 'border-l-[10px] border-l-indigo-600'}`} />
      </div>
      <span className={`absolute top-0.5 h-1.5 w-1.5 rounded-full border border-indigo-600 bg-white ${atEnd ? '-right-[3px]' : '-left-[3px]'}`} />
      <div className="flex items-center gap-1 pt-2">
        <span className="text-[8px] text-gray-600">◀</span>
        <span className="h-px flex-1 bg-gray-400" />
        <span className="px-1">Accrual Period</span>
        <span className="h-px flex-1 bg-gray-400" />
        <span className="text-[8px] text-gray-600">▶</span>
      </div>
    </div>
  </div>
);

/** Two periods, with an employee reaching Milestone 2 half way through the first. */
const TransitionTimeline = ({ rightAway }: { rightAway: boolean }) => (
  <div aria-hidden className="w-[28.75rem] max-w-full text-sm text-gray-900">
    <div className="flex items-end gap-4 pl-8">
      <div className="flex w-24 shrink-0 flex-col items-center">
        <span className="w-full rounded-md bg-gray-400 py-1 text-center">Milestone 1</span>
        <span className="h-3 border-l border-dashed border-gray-400" />
        <span className="w-full rounded-md bg-indigo-600 py-1 text-center text-white">Milestone 2</span>
      </div>
      <p className="self-start leading-snug">
        An employee becomes eligible for Milestone 2 during the accrual period{rightAway ? ', Milestone 2 accruals kick in right away.' : '. Milestone 2 accruals begin when the next accrual period starts.'}
      </p>
    </div>
    <div className="relative mt-1 flex border-l border-gray-400">
      {[0, 1].map((period) => (
        <div key={period} className="flex-1 border-r border-gray-400">
          <div className="flex h-1.5 items-center">
            {/* The dot sits at w-20 (the middle of the badges); earning starts there or with the next period. */}
            {period === 0 && <span className="h-px w-20 bg-gray-400" />}
            <span className={`flex-1 ${rightAway || period === 1 ? 'h-1.5 bg-indigo-600' : 'h-px bg-gray-400'}`} />
          </div>
          <div className="flex items-center gap-1 px-1 pt-2">
            <span className="text-[8px] text-gray-600">◀</span>
            <span className="h-px flex-1 bg-gray-400" />
            <span className="px-1">Accrual Period</span>
            <span className="h-px flex-1 bg-gray-400" />
            <span className="text-[8px] text-gray-600">▶</span>
          </div>
        </div>
      ))}
      <span className="absolute left-20 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full border border-indigo-600 bg-white" />
    </div>
  </div>
);

interface Option {
  title: string;
  text: string;
  diagram: ReactNode;
}

function InfoDialog({ title, options, onClose }: { title: string; options: Option[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  // A modal <dialog> keeps focus inside, closes on Escape and hands focus back afterwards.
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="accrual-info-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-2xl bg-white p-0 text-gray-900 shadow-2xl backdrop:bg-black/70"
    >
      <div className="flex items-center justify-between bg-gray-50 px-6 py-5">
        <h2 id="accrual-info-title" className="header-text text-2xl font-bold">
          {title}
        </h2>
        <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-12 items-center justify-center rounded-full border border-gray-400 bg-white hover:bg-gray-100">
          ✕
        </button>
      </div>
      <div className="divide-y divide-gray-300 px-6">
        {options.map((option) => (
          <div key={option.title} className="flex flex-wrap justify-between gap-6 py-7">
            <div className="max-w-xs">
              <h3 className="mb-2 text-lg font-semibold">{option.title}</h3>
              <p className="text-sm leading-relaxed text-gray-700">{option.text}</p>
            </div>
            {option.diagram}
          </div>
        ))}
      </div>
      <div className="flex justify-end bg-gray-50 px-6 py-4">
        <button type="button" autoFocus onClick={onClose} className="rounded-full bg-indigo-600 px-6 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Close
        </button>
      </div>
    </dialog>
  );
}

export const FirstAccrualDialog = ({ onClose }: { onClose: () => void }) => (
  <InfoDialog
    title="First Accrual Details"
    onClose={onClose}
    options={[
      {
        title: 'Prorated, Based On the Accrual Period',
        text: 'Choose this option if the employee should receive accrued time for just part of the period, based on the day they are hired.',
        diagram: <HireTimeline full={false} />,
      },
      {
        title: 'Award the Full Amount',
        text: 'Choose this option if the employee should receive the full accrual amount for the period in which they are hired, regardless of when in the period they are hired.',
        diagram: <HireTimeline full />,
      },
    ]}
  />
);

export const ReceivedTimeDialog = ({ onClose }: { onClose: () => void }) => (
  <InfoDialog
    title="When Employees Receive Accrued Time"
    onClose={onClose}
    options={[
      {
        title: 'At the Start of the Period',
        text: 'Choose this option if employees should receive all of the time off for the accrual period when it begins. This means that the accrued time will be available for employees to request off at the start of the period.',
        diagram: <GrantTimeline atEnd={false} />,
      },
      {
        title: 'At the End of the Period',
        text: 'Choose this option if employees should receive all of the time off for the accrual period when it ends. This means that the accrued time will be available for employees to request off at the end of the period.',
        diagram: <GrantTimeline atEnd />,
      },
    ]}
  />
);

export const TransitionDialog = ({ onClose }: { onClose: () => void }) => (
  <InfoDialog
    title="Milestone Transition Timing"
    onClose={onClose}
    options={[
      {
        title: 'Right When They Become Eligible',
        text: 'Choose this option if the accrual rules for the next milestone should kick in the day that the employee becomes eligible for the next milestone.',
        diagram: <TransitionTimeline rightAway />,
      },
      {
        title: 'At the End of the Accrual Period',
        text: 'Choose this option if the accrual rules for the next milestone should not begin until the end of the accrual period that the employee became eligible for it.',
        diagram: <TransitionTimeline rightAway={false} />,
      },
    ]}
  />
);
