'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Props {
  tabs: string[];
  current: string;
  onSelect: (tab: string) => void;
  /** Classes of a tab, selected or not. */
  tabClass: (active: boolean) => string;
  icon?: (tab: string) => React.ReactNode;
}

const GAP = 4; // gap-1

/** Tabs on one line; the ones that do not fit are listed under "More". */
export default function TabMenu({ tabs, current, onSelect, tabClass, icon }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(tabs.length);
  const [open, setOpen] = useState(false);
  const names = tabs.join('|');

  // The hidden copy holds every tab plus "More", so their widths are known whatever is on screen.
  useLayoutEffect(() => {
    const measure = () => {
      if (!box.current || !ruler.current) return;
      const widths = Array.from(ruler.current.children, (c) => (c as HTMLElement).offsetWidth);
      const more = widths.pop() || 0;
      const room = box.current.clientWidth;
      const all = widths.reduce((sum, w) => sum + w + GAP, -GAP);
      let count = 0;
      for (let used = more; count < widths.length && used + widths[count] + GAP <= room; count++) used += widths[count] + GAP;
      setFit(all <= room ? widths.length : count);
    };
    measure();
    const observer = new ResizeObserver(measure);
    // The ruler is watched too: its width changes when icons or fonts arrive.
    [box.current, ruler.current].forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [names]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const content = (t: string) => (
    <>
      {icon && (
        <span aria-hidden className="mr-2 empty:hidden">
          {icon(t)}
        </span>
      )}
      {t}
    </>
  );
  const select = (t: string) => {
    setOpen(false);
    onSelect(t);
  };
  const hidden = tabs.slice(fit);

  return (
    <div ref={box} className="relative min-w-0">
      <div className="absolute inset-x-0 top-0 h-0 overflow-hidden invisible" aria-hidden="true">
        <div ref={ruler} className="flex gap-1 w-max">
          {tabs.map((t) => (
            <span key={t} className={`whitespace-nowrap ${tabClass(false)}`}>
              {content(t)}
            </span>
          ))}
          <span className={`whitespace-nowrap ${tabClass(false)}`}>More ▾</span>
        </div>
      </div>
      <nav className="flex gap-1">
        {tabs.slice(0, fit).map((t) => (
          <button key={t} type="button" onClick={() => select(t)} className={`shrink-0 whitespace-nowrap ${tabClass(current === t)}`}>
            {content(t)}
          </button>
        ))}
        {hidden.length > 0 && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`shrink-0 whitespace-nowrap ${tabClass(hidden.includes(current))}`}>
            More ▾
          </button>
        )}
      </nav>
      {open && hidden.length > 0 && (
        <div className="absolute right-0 top-full mt-1 z-30 min-w-[14rem] max-h-80 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          {hidden.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => select(t)}
              className={`block w-full text-left px-4 py-2 text-sm ${current === t ? 'bg-indigo-100 text-indigo-800 font-semibold' : 'text-gray-800 hover:bg-gray-100'}`}
            >
              {content(t)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
