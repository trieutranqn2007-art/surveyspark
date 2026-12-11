import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        ink: { DEFAULT: '#2B2758', soft: '#4A4672', mute: '#7C789F' },
        brand: { 50: '#F4F2FF', 100: '#EDE9FF', 200: '#D9D1FF', 300: '#BFB2FF', 400: '#A897FF', 500: '#8F7CFF', 600: '#7A66F0', 700: '#6450D6', 800: '#4B3BA8' },
        peach: { 50: '#FFF5EF', 100: '#FFEADF', 300: '#FFCDB5', 400: '#FFBE9E', 500: '#FFA982', 600: '#E98A60' },
        cream: '#FFFAF6',
      },
      boxShadow: { sticker: '3px 3px 0 0 #2B2758', soft: '0 1px 2px rgba(43,39,88,.06), 0 4px 16px rgba(43,39,88,.06)' },
    },
  },
  plugins: [],
} satisfies Config;
