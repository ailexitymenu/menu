import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.ts'],
  theme: {
    extend: {
      // Brand palette: black, orange, dark gray and light gray. The rest are tints of those four.
      colors: {
        ink: { DEFAULT: '#171717', hover: '#2E2E2E', soft: '#4D4D4D' },
        accent: { DEFAULT: '#F25623', hover: '#FF6F42', deep: '#B8360A', tint: '#FDE9E2' },
        silver: '#DEDEDE',
        line: '#DEDEDE',
        mist: '#EBEBEB',
        canvas: '#F5F5F5',
      },
      fontFamily: {
        sans: ['var(--font-rupee)', 'var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display-rupee)', 'var(--font-display)', 'var(--font-body)', 'system-ui', 'sans-serif'],
        // Handwriting on feedback notes. Loaded only by the feedback board page.
        hand: ['var(--font-hand)', 'cursive'],
      },
      keyframes: {
        'price-old': { '0%, 45%': { opacity: '1' }, '50%, 95%': { opacity: '0' }, '100%': { opacity: '1' } },
        'price-new': { '0%, 45%': { opacity: '0' }, '50%, 95%': { opacity: '1' }, '100%': { opacity: '0' } },
        // A new note drops onto the board and settles at its own tilt (--tilt).
        'note-in': {
          '0%': { opacity: '0', transform: 'translateY(-48px) scale(1.15) rotate(calc(var(--tilt) - 10deg))' },
          '65%': { opacity: '1', transform: 'translateY(4px) scale(0.97) rotate(var(--tilt))' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1) rotate(var(--tilt))' },
        },
      },
      animation: {
        'price-old': 'price-old 7s ease-in-out infinite',
        'price-new': 'price-new 7s ease-in-out infinite',
        'note-in': 'note-in 0.7s cubic-bezier(0.2, 0.8, 0.3, 1) both',
      },
    },
  },
  plugins: [],
};

export default config;
