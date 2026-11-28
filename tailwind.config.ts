import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.ts'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        script: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Indigo – chữ, viền
        ink: { DEFAULT: '#2B2758', soft: '#4A4672', mute: '#7C789F' },
        // Lavender – nút chính, bóng
        brand: { 50: '#F4F2FF', 100: '#EDE9FF', 200: '#D9D1FF', 300: '#BFB2FF', 400: '#A897FF', 500: '#8F7CFF', 600: '#7A66F0', 700: '#6450D6', 800: '#4B3BA8' },
        // Peach – tia sét, nút phụ (giữ tên "pink" để các trang cũ tự đổi màu)
        pink: { 50: '#FFF5EF', 100: '#FFEADF', 200: '#FFDCCB', 300: '#FFCDB5', 400: '#FFBE9E', 500: '#FFA982', 600: '#E98A60' },
        peach: { DEFAULT: '#FFBE9E', soft: '#FFE6D8' },
        cream: '#FFFAF6',
      },
      boxShadow: {
        glass: '4px 4px 0 0 #2B2758',
        glow: '4px 4px 0 0 #2B2758',
        sticker: '4px 4px 0 0 #2B2758',
        'sticker-lg': '6px 6px 0 0 #2B2758',
        'sticker-lav': '5px 5px 0 0 #8F7CFF',
        'sticker-peach': '5px 5px 0 0 #FFBE9E',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        twinkle: { '0%,100%': { opacity: '.25', transform: 'scale(.6) rotate(0deg)' }, '50%': { opacity: '1', transform: 'scale(1) rotate(45deg)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        spin: { to: { transform: 'rotate(360deg)' } },
        wiggle: { '0%,100%': { transform: 'rotate(-3deg)' }, '50%': { transform: 'rotate(3deg)' } },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        twinkle: 'twinkle 3s ease-in-out infinite',
        marquee: 'marquee 28s linear infinite',
        'spin-slow': 'spin 40s linear infinite',
        wiggle: 'wiggle 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
