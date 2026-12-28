// Small pictures shown inside the contact and social link boxes, by field key.
const LINE = {
  building: 'M6 3h12v18H6zM10 21v-3h4v3M9.5 7h1M13.5 7h1M9.5 11h1M13.5 11h1M9.5 15h1M13.5 15h1',
  mobile: 'M7 3h10v18H7zM11 18h2',
  home: 'M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6',
};
const SOLID = {
  linkedin: 'M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zm2 7v8h2.7v-8zm1.35-4a1.55 1.55 0 100 3.1 1.55 1.55 0 000-3.1zM11 10v8h2.7v-4.2c0-1.1.5-1.8 1.4-1.8s1.2.7 1.2 1.8V18H19v-4.8c0-2.3-1.2-3.4-2.9-3.4a2.6 2.6 0 00-2.4 1.3V10z',
  x: 'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm1.5 3.5l4.3 5.9-4.4 5.1h1.5l3.6-4.2 3 4.2h3.6l-4.6-6.3 4-4.7H16l-3.2 3.8-2.7-3.8z',
  facebook: 'M12 2a10 10 0 00-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.5 2.9h-2.3v7A10 10 0 0012 2z',
};

const FIELD_ICONS: Record<string, keyof typeof LINE | keyof typeof SOLID> = {
  work_phone: 'building',
  work_email: 'building',
  mobile_phone: 'mobile',
  home_phone: 'home',
  home_email: 'home',
  linkedin_url: 'linkedin',
  twitter_feed: 'x',
  social_links_facebook_url: 'facebook',
};

export const hasFieldIcon = (key: string) => key in FIELD_ICONS;

/** Sits at the left of the box; the box needs a `relative` wrapper and left padding. */
export function FieldIcon({ name }: { name: string }) {
  const icon = FIELD_ICONS[name];
  if (!icon) return null;
  const solid = icon in SOLID;
  return (
    <svg
      viewBox="0 0 24 24"
      className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
      fill={solid ? 'currentColor' : 'none'}
      stroke={solid ? 'none' : 'currentColor'}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={solid ? SOLID[icon as keyof typeof SOLID] : LINE[icon as keyof typeof LINE]} />
    </svg>
  );
}
