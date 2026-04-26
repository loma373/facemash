import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b0b0c',
        panel: '#141416',
        accent: '#ff3366',
      },
    },
  },
  plugins: [],
} satisfies Config;
