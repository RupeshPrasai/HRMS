'use client';

import { useEffect, useState } from 'react';
import { CATEGORIES, Category, styleAttr } from '@/lib/fieldStyles';
import { useFieldChoice } from '@/lib/useFieldChoice';
import DatePicker, { DateRangePicker } from '@/components/DatePicker';
import { FIELD_STYLES, DEFAULT_FIELD, applyField, getStoredField } from '@/lib/theme';

/** How each option looks on its card (drawn with a div, so the live style does not affect it). */
const SAMPLES: Record<string, React.CSSProperties> = {
  default: { borderRadius: 8 },
  rounded: { borderRadius: 8 },
  curved: { borderRadius: 14 },
  pill: { borderRadius: 999 },
  square: { borderRadius: 0 },
  filled: { borderRadius: 10, background: '#eef1f6', borderColor: 'transparent' },
  underline: { borderRadius: 0, borderWidth: '0 0 2px 0' },
};

const inputClass = 'w-full px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400';

function TextBoxStyles() {
  const [style, setStyle] = useState(DEFAULT_FIELD);

  useEffect(() => setStyle(getStoredField()), []);

  const choose = (key: string) => {
    setStyle(key);
    applyField(key);
  };

  return (
    <>
      <p className="text-sm text-gray-600 mb-4">Shape of text boxes, dropdowns and date fields.</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(FIELD_STYLES).map(([key, f]) => (
          <button
            key={key}
            onClick={() => choose(key)}
            className={`rounded-xl border-2 p-3 text-left transition ${
              style === key ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div className="h-9 px-3 flex items-center border border-gray-400 bg-white text-xs text-gray-400" style={SAMPLES[key]}>
              Text
            </div>
            <span className="block mt-2 text-sm font-medium text-gray-800">{f.label}</span>
            <span className="block text-xs text-gray-500">{f.note}</span>
            {style === key && <span className="block text-xs text-indigo-700">Selected</span>}
          </button>
        ))}
      </div>

      <div className="mt-8 p-5 bg-white border border-gray-200 rounded-xl space-y-4">
        <p className="text-xs font-semibold text-gray-500 uppercase">Preview</p>
        <label className="block text-sm text-gray-700">
          Employee ID
          <input type="text" className={`${inputClass} mt-1`} placeholder="Type here" />
        </label>
        <label className="block text-sm text-gray-700">
          Gender
          <select className={`${inputClass} mt-1`} defaultValue="">
            <option value="">Select</option>
            <option>Female</option>
            <option>Male</option>
            <option>Other</option>
            <option>Prefer not to say</option>
          </select>
        </label>
        <label className="block text-sm text-gray-700">
          Notes
          <textarea className={`${inputClass} mt-1`} rows={3} placeholder="Type here" />
        </label>
      </div>
    </>
  );
}

const cardClass = (selected: boolean) =>
  `relative rounded-xl border-2 p-3 text-center transition ${
    selected ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
  }`;

/** A small picture of one control, drawn in whatever style its wrapper asks for. */
function Sample({ category }: { category: Category }) {
  const quiet = { tabIndex: -1, onChange: () => {} };
  switch (category) {
    case 'calendar':
      return (
        <div data-calendar className="w-full rounded-lg border border-gray-200 bg-white p-1.5 text-gray-900">
          <div data-cal-head className="flex justify-between px-1 text-[11px] font-semibold mb-1">
            <span>‹</span>
            <span>January</span>
            <span>›</span>
          </div>
          <div data-cal-grid className="grid grid-cols-4 gap-y-1 text-xs">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((d) => (
              <button
                key={d}
                type="button"
                tabIndex={-1}
                data-cal-day
                data-selected={d === 6 || undefined}
                className={`mx-auto w-7 h-7 rounded-full ${d === 6 ? 'bg-indigo-600 text-white' : 'text-gray-800'}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      );
    case 'check':
    case 'radio': {
      const type = category === 'check' ? 'checkbox' : 'radio';
      return (
        <div className="flex gap-4">
          <input type={type} checked className="w-4 h-4" {...quiet} />
          <input type={type} checked={false} className="w-4 h-4" {...quiet} />
        </div>
      );
    }
    case 'file':
      return <input type="file" className="w-full text-xs text-gray-500" {...quiet} />;
    default:
      return (
        <label className="block text-sm font-medium text-gray-700 text-left">
          First name
          <span className="block mt-1 h-7 rounded border border-gray-300 bg-white" />
        </label>
      );
  }
}

/** Real controls in the chosen style, to try it out. */
function Preview({ category }: { category: Category }) {
  const [date, setDate] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });
  const [checked, setChecked] = useState(true);
  const [status, setStatus] = useState('Active');

  if (category === 'calendar')
    return (
      <div className="max-w-xs space-y-4 text-sm text-gray-700">
        <div>
          Joining date
          <DatePicker value={date} onChange={setDate} className={`${inputClass} mt-1`} />
        </div>
        <div>
          Leave period (date range)
          <DateRangePicker value={range} onChange={setRange} className={`${inputClass} mt-1`} />
        </div>
      </div>
    );
  if (category === 'check')
    return (
      <label className="flex items-center gap-2 text-sm text-gray-800">
        <input type="checkbox" className="w-4 h-4" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        Require approval
      </label>
    );
  if (category === 'radio')
    return (
      <div className="flex gap-6">
        {['Active', 'Inactive'].map((s) => (
          <label key={s} className="flex items-center gap-2 text-sm text-gray-800">
            <input type="radio" name="preview-status" className="w-4 h-4" checked={status === s} onChange={() => setStatus(s)} />
            {s}
          </label>
        ))}
      </div>
    );
  if (category === 'file') return <input type="file" aria-label="Choose a file" className="w-full text-sm text-gray-600" />;
  return (
    <label className="block text-sm font-medium text-gray-700">
      Employee name
      <input type="text" className={`${inputClass} mt-1`} placeholder="Type here" />
    </label>
  );
}

function CategoryStyles({ category }: { category: Category }) {
  const [style, choose] = useFieldChoice(category);

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(CATEGORIES[category].options).map(([key, o]) => (
          <div key={key} className={cardClass(style === key)}>
            <div
              data-sample
              {...{ [styleAttr(category)]: key }}
              className="pointer-events-none flex min-h-[3.5rem] items-center justify-center"
              aria-hidden
            >
              <Sample category={category} />
            </div>
            <span className="block mt-2 text-sm font-medium text-gray-800">{o.label}</span>
            <span className="block text-xs text-gray-500">{o.note}</span>
            {style === key && <span className="block text-xs text-indigo-700">Selected</span>}
            <button
              type="button"
              onClick={() => choose(key)}
              className="absolute inset-0 rounded-xl"
              aria-label={o.label}
              aria-pressed={style === key}
            />
          </div>
        ))}
      </div>

      <div className="mt-8 p-5 bg-white border border-gray-200 rounded-xl">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Preview</p>
        <Preview category={category} />
      </div>
    </>
  );
}

const TABS: ['text' | Category, string][] = [
  ['text', 'Text Boxes'],
  ...(Object.keys(CATEGORIES) as Category[]).filter((c) => c !== 'photo').map((c): [Category, string] => [c, CATEGORIES[c].title]),
];

export default function FormFieldStylePage() {
  const [tab, setTab] = useState<'text' | Category>('text');

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Form Field Style</h1>
      <p className="text-sm text-gray-600 mt-1 mb-4">
        Choose how form fields look across the application. It is saved on this browser.
      </p>

      <div role="tablist" className="flex flex-wrap gap-x-5 border-b border-gray-200 mb-5">
        {TABS.map(([key, title]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 py-2 text-sm font-semibold ${
              tab === key ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      {tab === 'text' ? <TextBoxStyles /> : <CategoryStyles key={tab} category={tab} />}
    </div>
  );
}

