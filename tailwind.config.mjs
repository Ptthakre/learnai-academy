import typography from '@tailwindcss/typography';

const withOpacity = (variableName) => `rgb(var(${variableName}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Plus Jakarta Sans',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'Roboto Mono',
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        page: withOpacity('--bg-page-rgb'),
        surface: withOpacity('--bg-surface-rgb'),
        surface2: withOpacity('--bg-surface-2-rgb'),
        ink: withOpacity('--text-ink-rgb'),
        body: withOpacity('--text-body-rgb'),
        muted: withOpacity('--text-muted-rgb'),
        line: withOpacity('--border-line-rgb'),
        lineStrong: withOpacity('--border-strong-rgb'),
        brand: {
          DEFAULT: withOpacity('--brand-rgb'),
          solid: withOpacity('--brand-solid-rgb'),
          hover: withOpacity('--brand-hover-rgb'),
          soft: withOpacity('--brand-soft-rgb'),
          ink: withOpacity('--brand-ink-rgb'),
        },
        accent: {
          DEFAULT: withOpacity('--accent-rgb'),
          soft: withOpacity('--accent-soft-rgb'),
          ink: withOpacity('--accent-ink-rgb'),
        },
        violetBrand: {
          DEFAULT: withOpacity('--violet-rgb'),
          soft: withOpacity('--violet-soft-rgb'),
          ink: withOpacity('--violet-ink-rgb'),
        },
        ok: {
          DEFAULT: withOpacity('--ok-rgb'),
          soft: withOpacity('--ok-soft-rgb'),
          ink: withOpacity('--ok-ink-rgb'),
        },
        warn: {
          DEFAULT: withOpacity('--warn-rgb'),
          soft: withOpacity('--warn-soft-rgb'),
          ink: withOpacity('--warn-ink-rgb'),
        },
        danger: {
          DEFAULT: withOpacity('--danger-rgb'),
          soft: withOpacity('--danger-soft-rgb'),
          ink: withOpacity('--danger-ink-rgb'),
        },
      },
      boxShadow: {
        'card-sm': 'var(--shadow-card-sm)',
        'card-md': 'var(--shadow-card-md)',
        'glow-brand': 'var(--shadow-glow)',
      },
    },
  },
  plugins: [typography],
};
