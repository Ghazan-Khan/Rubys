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
        // Dusty rose brand ramp. 600 is the darkest shade that keeps white button
        // text at WCAG AA contrast; 500 is the signature dusty rose accent.
        ruby: {
          50: '#FDF6F7',
          100: '#F9EBED',
          200: '#F2D6DA',
          300: '#E5B9C0',
          400: '#D8A1AB',
          500: '#C98591',
          600: '#9E5F6C',
          700: '#854C58',
          800: '#6C3C46',
          900: '#55303A',
          950: '#341B20',
        },
        charcoal: {
          50: '#f6f6f6',
          100: '#e7e7e7',
          200: '#d1d1d1',
          300: '#b0b0b0',
          400: '#6b6b6b',
          500: '#6d6d6d',
          600: '#5d5d5d',
          700: '#4f4f4f',
          800: '#3d3b3b',
          900: '#292526',
          950: '#1c1919',
        },
        ivory: '#FFF9F5',
        blush: '#F4E4E5',
        rose: {
          DEFAULT: '#A25E6A',
          light: '#C98591',
        },
        gold: {
          DEFAULT: '#8A6A38',
          light: '#B99A62',
        },
        ink: '#292526',
        muted: '#777171',
        line: '#EDE2DD',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        editorial: ['var(--font-editorial)', 'Playfair Display', 'Georgia', 'serif'],
        urdu: ['var(--font-urdu)', 'Noto Nastaliq Urdu', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(41, 37, 38, 0.04), 0 8px 24px -12px rgba(41, 37, 38, 0.12)',
        lift: '0 2px 4px rgba(41, 37, 38, 0.05), 0 18px 40px -16px rgba(41, 37, 38, 0.2)',
      },
    },
  },
  plugins: [],
};
export default config;
