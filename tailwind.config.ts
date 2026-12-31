import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Rubys.pk brand system. Primary red (#E50914) is used for primary
        // buttons and accents; deep red (#B8000B) and dark red (#850008) are
        // used for text, hover states and gradients. White/soft backgrounds
        // keep the storefront clean and let red stay an accent.
        ruby: {
          50: '#FFF6F6',
          100: '#FFEBEB',
          200: '#FFD5D5',
          300: '#FFA6A6',
          400: '#FF4D55',
          500: '#F01821',
          600: '#E50914',
          700: '#B8000B',
          800: '#850008',
          900: '#640006',
          950: '#3A0003',
        },
        charcoal: {
          50: '#F5F5F5',
          100: '#E7E7E7',
          200: '#D1D1D1',
          300: '#B0B0B0',
          400: '#6B6B6B',
          500: '#666666',
          600: '#555555',
          700: '#444444',
          800: '#333333',
          900: '#222222',
          950: '#151515',
        },
        ivory: '#FFF8F8', // soft background
        blush: '#FDECEC',
        rose: {
          DEFAULT: '#B8000B', // deep red for accessible text accents
          light: '#FF6B6B',
        },
        gold: {
          DEFAULT: '#B8000B', // eyebrow / small accent text (kept as token name)
          light: '#FF8A8A',
        },
        ink: '#222222', // dark text
        muted: '#666666', // secondary text
        line: '#EAEAEA', // borders
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        editorial: ['var(--font-editorial)', 'Playfair Display', 'Georgia', 'serif'],
        urdu: ['var(--font-urdu)', 'Noto Nastaliq Urdu', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(34, 34, 34, 0.04), 0 8px 24px -12px rgba(34, 34, 34, 0.12)',
        lift: '0 2px 4px rgba(34, 34, 34, 0.05), 0 18px 40px -16px rgba(34, 34, 34, 0.2)',
      },
    },
  },
  plugins: [],
};
export default config;
