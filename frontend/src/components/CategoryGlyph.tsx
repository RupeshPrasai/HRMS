import { CategoryIcon } from '@/lib/timeOff';

const ICON_PATHS: Record<CategoryIcon, string> = {
  palm: 'M13 8c-1 4-1 8 0 12M6 20h12M12 8C10 5 6 5 4 8c3-1 5-1 8 0zm0 0c2-3 6-3 8 0-3-1-5-1-8 0zm0 0c-3 0-5 2-5 5 1-2 3-4 5-5zm0 0c3 0 5 2 5 5-1-2-3-4-5-5zm0 0c-1-2 0-4 2-5',
  briefcase: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  medical: 'M9 4h6v3H9zM9 5H6v15h12V5h-3M12 10v6M9 13h6',
  calendar: 'M20 11V6H4v14h8M4 10h16M8 4v4M16 4v4M17 13a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17 15v2h2',
};

/** Line drawing for a time off category. */
const CategoryGlyph = ({ name, className = 'h-5 w-5' }: { name: CategoryIcon; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden>
    <path d={ICON_PATHS[name]} />
  </svg>
);

export default CategoryGlyph;

export const CalendarHeart = ({ className = 'h-5 w-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M7 2v3M17 2v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" />
    <path fill="currentColor" strokeWidth={1} d="M12 17.500l-2.700-2.600a1.700 1.700 0 012.700-2.100 1.700 1.700 0 012.700 2.100z" />
  </svg>
);
