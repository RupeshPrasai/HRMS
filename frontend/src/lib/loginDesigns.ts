import type { IconName } from '@/components/LoginScreen';

export type DesignKey =
  | 'midnight-gold'
  | 'glass-blue'
  | 'corporate-blue'
  | 'campus-navy'
  | 'network-purple'
  | 'warm-minimal';

export interface LoginDesign {
  label: string;
  tagline: string;
  subtitle: string;
  features: [IconName, string][];
  page: string;
  text: string;
  accent: string;
  chip: string;
  /** Laid over an uploaded photo so the text stays readable. */
  veil: string;
  card: string;
  cardBorder: string;
  cardText: string;
  fieldBg: string;
  fieldBorder: string;
  link: string;
  button: string;
  buttonText: string;
}

const darkCard = { cardText: '#ffffff', fieldBg: 'rgba(255,255,255,0.08)', fieldBorder: 'rgba(255,255,255,0.14)' };
const lightCard = { cardText: '#111a3d', fieldBg: '#ffffff', fieldBorder: '#d5dbea' };

export const LOGIN_DESIGNS: Record<DesignKey, LoginDesign> = {
  'midnight-gold': {
    label: 'Midnight Gold',
    tagline: 'Empowering People. Building a Better Tomorrow.',
    subtitle: 'Access your HRMS account',
    features: [['people', 'People First'], ['chart', 'Drive Performance'], ['star', 'Grow Together']],
    page: '#0b1020', text: '#ffffff', accent: '#e6bd62', chip: 'rgba(11,16,32,0.55)',
    veil: 'linear-gradient(90deg, rgba(8,12,26,0.85), rgba(8,12,26,0.35))',
    card: 'rgba(14,16,26,0.88)', cardBorder: '#8a6f37', ...darkCard,
    link: '#f1d48c', button: 'linear-gradient(90deg,#f1d48c,#c99a3f)', buttonText: '#1a1405',
  },
  'glass-blue': {
    label: 'Glass Blue',
    tagline: 'A Smarter HR Experience for a Greater Workplace',
    subtitle: 'Enter your credentials to continue',
    features: [['chart', 'Be Productive'], ['people', 'Work Together'], ['star', 'Achieve More']],
    page: '#dcebfb', text: '#14234b', accent: '#14234b', chip: 'rgba(255,255,255,0.65)',
    veil: 'linear-gradient(90deg, rgba(235,244,255,0.9), rgba(235,244,255,0.35))',
    card: 'rgba(255,255,255,0.72)', cardBorder: '#ffffff', ...lightCard,
    link: '#2747b8', button: 'linear-gradient(90deg,#27469f,#4a6fe3)', buttonText: '#ffffff',
  },
  'corporate-blue': {
    label: 'Corporate Blue',
    tagline: 'Manage. Empower. Grow.',
    subtitle: "Let's get you started",
    features: [['people', 'Your People'], ['chart', 'Your Progress'], ['shield', 'Your Data']],
    page: '#f6f8ff', text: '#101a42', accent: '#2747a8', chip: 'rgba(255,255,255,0.8)',
    veil: 'linear-gradient(90deg, rgba(246,248,255,0.94), rgba(246,248,255,0.35))',
    card: '#ffffff', cardBorder: '#e6e9f2', ...lightCard,
    link: '#2f54e0', button: '#2f5fd0', buttonText: '#ffffff',
  },
  'campus-navy': {
    label: 'Campus Navy',
    tagline: 'Together we grow, together we succeed.',
    subtitle: 'Welcome back!',
    features: [['chart', 'Streamlined HR'], ['people', 'Better Experience'], ['shield', 'Stronger Organization']],
    page: '#0f1d45', text: '#ffffff', accent: '#e6bd62', chip: 'rgba(15,29,69,0.7)',
    veil: 'linear-gradient(90deg, rgba(12,24,60,0.92), rgba(12,24,60,0.25))',
    card: '#ffffff', cardBorder: '#e6e9f2', ...lightCard,
    link: '#1c2f6b', button: '#12224f', buttonText: '#ffffff',
  },
  'network-purple': {
    label: 'Network Purple',
    tagline: 'Smarter HR. Stronger Organization.',
    subtitle: 'Access your account',
    features: [['star', 'Automate Workflows'], ['chart', 'Unlock Insights'], ['people', 'Build Culture']],
    page: 'linear-gradient(120deg,#0a0f3a,#1b1460 60%,#2a1a6e)', text: '#ffffff', accent: '#a9b4ff', chip: 'rgba(40,36,120,0.6)',
    veil: 'linear-gradient(90deg, rgba(10,15,58,0.9), rgba(30,20,96,0.5))',
    card: 'rgba(18,20,66,0.82)', cardBorder: '#4650b8', ...darkCard,
    link: '#b9c2ff', button: 'linear-gradient(90deg,#8b5cf6,#4f9cf0)', buttonText: '#ffffff',
  },
  'warm-minimal': {
    label: 'Warm Minimal',
    tagline: 'Your People. Our Priority.',
    subtitle: 'Enter your credentials to continue',
    features: [['shield', 'Secure & Reliable'], ['people', 'People Centric'], ['chart', 'Continuous Growth']],
    page: 'linear-gradient(100deg,#f7f1e8,#e4d8c8)', text: '#3b2d1f', accent: '#4a3520', chip: 'rgba(255,252,246,0.75)',
    veil: 'linear-gradient(90deg, rgba(247,241,232,0.94), rgba(247,241,232,0.35))',
    card: '#fbf7f0', cardBorder: '#ffffff', ...lightCard, cardText: '#33271a', fieldBorder: '#e0d5c4',
    link: '#6b4e22', button: 'linear-gradient(90deg,#e0bd74,#c2944a)', buttonText: '#2a1c08',
  },
};
