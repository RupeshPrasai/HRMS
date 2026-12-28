import type { Config } from 'tailwindcss';
import { darkColors, darkPalette } from './tailwind.dark';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      ...darkColors,
      colors: {
      indigo: {
        50: 'rgb(var(--c-50) / <alpha-value>)',
        100: 'rgb(var(--c-100) / <alpha-value>)',
        200: 'rgb(var(--c-200) / <alpha-value>)',
        300: 'rgb(var(--c-300) / <alpha-value>)',
        400: 'rgb(var(--c-400) / <alpha-value>)',
        500: 'rgb(var(--c-500) / <alpha-value>)',
        600: 'rgb(var(--c-600) / <alpha-value>)',
        700: 'rgb(var(--c-700) / <alpha-value>)',
        800: 'rgb(var(--c-800) / <alpha-value>)',
        900: 'rgb(var(--c-900) / <alpha-value>)',
      },
        primary: '#2563eb',
        secondary: '#64748b',
        success: '#10b981',
        warning: '#f59e0b',
        danger: '#ef4444',
        info: '#06b6d4',
      },
      fontFamily: {
        sans: ['Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [darkPalette],
};

export default config;
