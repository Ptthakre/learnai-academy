import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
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
        google: {
          bg: '#ffffff',
          surface: '#f8f9fa',
          surface2: '#f1f3f4',
          ink: '#202124',
          muted: '#5f6368',
          border: '#dadce0',
          borderSoft: '#e8eaed',
          blue: '#1a73e8',
          blueHover: '#1557b0',
          blueSoft: '#e8f0fe',
          red: '#ea4335',
          redSoft: '#fce8e6',
          yellow: '#fbbc04',
          yellowSoft: '#fef7e0',
          green: '#34a853',
          greenSoft: '#e6f4ea',
        },
      },
      boxShadow: {
        'google-sm': '0 1px 2px 0 rgba(60, 64, 67, 0.12), 0 1px 3px 1px rgba(60, 64, 67, 0.08)',
        'google-md': '0 1px 3px 0 rgba(60, 64, 67, 0.16), 0 4px 8px 3px rgba(60, 64, 67, 0.10)',
      },
    },
  },
  plugins: [typography],
};
