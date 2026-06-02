/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
        arabic: ['IBM Plex Sans Arabic', 'sans-serif'],
      },
      colors: {
        // All colors defined as CSS variables in index.css
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],  // 11px
        'xs':  ['0.75rem',   { lineHeight: '1rem' }],   // 12px
        'sm':  ['0.8125rem', { lineHeight: '1.25rem' }], // 13px
        'base':['0.875rem',  { lineHeight: '1.375rem' }], // 14px
        'md':  ['1rem',      { lineHeight: '1.5rem' }],  // 16px
        'lg':  ['1.25rem',   { lineHeight: '1.75rem' }], // 20px
        'xl':  ['1.75rem',   { lineHeight: '2rem' }],    // 28px
      },
      animation: {
        'globe-drift': 'globe-drift 120s linear infinite',
        'scan-pulse': 'scan-pulse 4s ease-in-out infinite',
        'bar-resolve': 'bar-resolve 250ms ease-out forwards',
        'skeleton-pulse': 'skeleton-pulse 1.5s ease-in-out infinite',
        'fade-in': 'fade-in 200ms ease-out forwards',
        'slide-in': 'slide-in 200ms ease-out forwards',
      },
      keyframes: {
        'globe-drift': {
          '0%':   { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'scan-pulse': {
          '0%, 100%': { opacity: '0.04' },
          '50%':      { opacity: '0.07' },
        },
        'bar-resolve': {
          '0%':   { width: '0%' },
          '100%': { width: 'var(--bar-width)' },
        },
        'skeleton-pulse': {
          '0%, 100%': { opacity: '0.4' },
          '50%':      { opacity: '0.7' },
        },
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-in': {
          '0%':   { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
