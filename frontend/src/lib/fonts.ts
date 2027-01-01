import { Inter, Lato, Merriweather, Montserrat, Nunito, Open_Sans, Poppins, Roboto } from 'next/font/google';

/*
 * Font styles (Settings > Appearance > Font Style). next/font serves the files
 * from this app; preload is off so a font is only downloaded once it is used.
 */
const inter = Inter({ subsets: ['latin'], preload: false });
const roboto = Roboto({ subsets: ['latin'], weight: ['400', '500', '700', '900'], preload: false });
const openSans = Open_Sans({ subsets: ['latin'], preload: false });
const lato = Lato({ subsets: ['latin'], weight: ['400', '700', '900'], preload: false });
const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800', '900'], preload: false });
const nunito = Nunito({ subsets: ['latin'], preload: false });
const montserrat = Montserrat({ subsets: ['latin'], preload: false });
const merriweather = Merriweather({ subsets: ['latin'], weight: ['400', '700', '900'], preload: false });

export const FONTS: Record<string, { label: string; note: string; family?: string }> = {
  default: { label: 'Default', note: 'As each screen is designed' },
  inter: { label: 'Inter', note: 'Clean and clear', family: inter.style.fontFamily },
  roboto: { label: 'Roboto', note: 'Neutral and compact', family: roboto.style.fontFamily },
  opensans: { label: 'Open Sans', note: 'Easy to read', family: openSans.style.fontFamily },
  lato: { label: 'Lato', note: 'Warm and professional', family: lato.style.fontFamily },
  poppins: { label: 'Poppins', note: 'Rounded and modern', family: poppins.style.fontFamily },
  nunito: { label: 'Nunito', note: 'Soft and friendly', family: nunito.style.fontFamily },
  montserrat: { label: 'Montserrat', note: 'Wide and bold', family: montserrat.style.fontFamily },
  merriweather: { label: 'Merriweather', note: 'Classic serif', family: merriweather.style.fontFamily },
};

/**
 * !important so the chosen font also replaces fonts set inline on a screen.
 * The data-font-sample rules come last to keep each option card in its own font.
 */
export function fontStylesCss(): string {
  const chosen = Object.entries(FONTS).filter(([, f]) => f.family);
  const rule = (selector: string, family: string) => `${selector}{font-family:${family} !important}`;
  return [
    ...chosen.map(([key, f]) => rule(`html[data-font='${key}'] body,html[data-font='${key}'] body *:not(code,pre,.font-mono)`, f.family!)),
    ...chosen.map(([key, f]) => rule(`html[data-font] body [data-font-sample='${key}'],html[data-font] body [data-font-sample='${key}'] *`, f.family!)),
  ].join('\n');
}
