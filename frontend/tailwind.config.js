/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#04080F', // Background
          900: '#080E1C', // Card background
          800: '#0C1426', // Elevated element
          700: '#101A2E', // Hover state
          600: '#162035', // Border
        },
        gold: {
          400: '#E8C56A', // Bright
          500: '#C9A84C', // Accent
          600: '#7A6228', // Dim
        },
        status: {
          critical: '#EF4444',
          warning: '#F59E0B',
          pass: '#10B981',
          info: '#4A90D9'
        },
        slate: {
          200: '#D0D8EC', // Body text
          400: '#7A8FAD', // Subdued
          600: '#3A4E72', // Muted
        }
      },
      fontFamily: {
        serif: ['"Libre Baskerville"', 'serif'],
        sans: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      }
    },
  },
  plugins: [],
}
