import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        script: ['"Dancing Script"', 'cursive'],
      },
      colors: {
        ink: { DEFAULT: '#17163B', soft: '#4A4870', mute: '#7D7BA3' },
        brand: { 50: '#F3F1FF', 100: '#E9E5FF', 200: '#D5CDFF', 300: '#B7A9FF', 400: '#9883FF', 500: '#7B61FF', 600: '#6347F5', 700: '#5136D6', 800: '#3F2AAA' },
        pink: { 400: '#F178D6', 500: '#E455C5', 600: '#C93BAA' },
      },
      boxShadow: {
        glass: '0 10px 40px -12px rgba(99,71,245,.25), inset 0 1px 0 rgba(255,255,255,.8)',
        glow: '0 12px 40px -8px rgba(123,97,255,.55)',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-14px)' } },
        twinkle: { '0%,100%': { opacity: '.2', transform: 'scale(.6) rotate(0deg)' }, '50%': { opacity: '1', transform: 'scale(1) rotate(45deg)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        blob: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '33%': { transform: 'translate(30px,-40px) scale(1.1)' }, '66%': { transform: 'translate(-20px,20px) scale(.95)' } },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        twinkle: 'twinkle 3s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
        blob: 'blob 18s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
