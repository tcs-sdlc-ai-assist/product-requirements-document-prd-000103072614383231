const defaultTheme = require('tailwindcss/defaultTheme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      /* ------------------------------------------------------------------ */
      /*  COLOR SYSTEM — design-minimalist, healthcare/compliance register   */
      /*                                                                    */
      /*  Accent: teal (~175° OKLCH) — clinical trust, not default blue.    */
      /*  Neutrals: cool-gray with a whisper of teal temperature.           */
      /*  All semantic role tokens are alpha-capable (space-separated RGB   */
      /*  channels) so Tailwind `/opacity` modifiers work.                  */
      /* ------------------------------------------------------------------ */
      colors: {
        /* --- Semantic role tokens (alpha-capable via CSS custom props) --- */
        background:       'rgb(var(--color-background) / <alpha-value>)',
        surface:          'rgb(var(--color-surface) / <alpha-value>)',
        'surface-raised': 'rgb(var(--color-surface-raised) / <alpha-value>)',
        foreground:       'rgb(var(--color-foreground) / <alpha-value>)',
        'foreground-muted': 'rgb(var(--color-foreground-muted) / <alpha-value>)',
        border:           'rgb(var(--color-border) / <alpha-value>)',
        ring:             'rgb(var(--color-ring) / <alpha-value>)',

        /* --- Primary scale (teal ~175° OKLCH, eased chroma at extremes) --- */
        primary: {
          50:  '#effefa',
          100: '#c8fff2',
          200: '#91fee6',
          300: '#52f5d6',
          400: '#1ee0c1',
          500: '#06c4a8',
          600: '#019e8a',
          700: '#067e70',
          800: '#0a635a',
          900: '#0d524b',
          950: '#00322e',
        },

        /* --- Secondary (muted neutral — NOT a second brand hue) --- */
        secondary: {
          50:  '#f7f8f9',
          100: '#edeef1',
          200: '#d8dbe0',
          300: '#b5bac4',
          400: '#8d95a2',
          500: '#6f7887',
          600: '#5a616f',
          700: '#494f5b',
          800: '#3f444d',
          900: '#373b43',
          950: '#24272c',
        },

        /* --- Neutral scale (cool-gray, whisper of teal temperature, OKLCH-even) --- */
        neutral: {
          50:  '#f8fafb',
          100: '#f1f4f6',
          200: '#e4e8ec',
          300: '#cdd3d9',
          400: '#9ba5af',
          500: '#6e7a86',
          600: '#566370',
          700: '#47525c',
          800: '#3d464e',
          900: '#353d44',
          950: '#0b0e11',
        },

        /* --- Status colors (desaturated, small tonal badges) --- */
        success: {
          50:  '#f0faf4',
          100: '#dbf5e4',
          200: '#b9e9cb',
          300: '#84d6a6',
          400: '#4dba7c',
          500: '#2a9f60',
          600: '#1c814d',
          700: '#186740',
          800: '#175235',
          900: '#14432d',
          foreground: '#1c814d',
          background: '#f0faf4',
        },
        warning: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#d9970a',
          600: '#b47506',
          700: '#92610a',
          800: '#784f0e',
          900: '#654112',
          foreground: '#92610a',
          background: '#fffbeb',
        },
        error: {
          50:  '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#dc4545',
          600: '#b91c1c',
          700: '#991b1b',
          800: '#7f1d1d',
          900: '#6b1e1e',
          foreground: '#b91c1c',
          background: '#fef2f2',
        },
        info: {
          50:  '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          foreground: '#2563eb',
          background: '#eff6ff',
        },
      },

      /* --- Typography (Inter sans + JetBrains Mono) --- */
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
        mono: ['"JetBrains Mono"', 'monospace'],
      },

      /* --- Type scale (~1.25 ratio, generous line-heights) --- */
      fontSize: {
        xs:   ['0.75rem',  { lineHeight: '1rem' }],
        sm:   ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem',     { lineHeight: '1.5rem' }],
        lg:   ['1.125rem', { lineHeight: '1.75rem' }],
        xl:   ['1.25rem',  { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem',  { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem', letterSpacing: '-0.015em' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem', letterSpacing: '-0.02em' }],
      },

      /* --- Spacing (4px base rhythm) --- */
      spacing: {
        0.5: '2px',
        1:   '4px',
        1.5: '6px',
        2:   '8px',
        2.5: '10px',
        3:   '12px',
        3.5: '14px',
        4:   '16px',
        5:   '20px',
        6:   '24px',
        7:   '28px',
        8:   '32px',
        9:   '36px',
        10:  '40px',
        11:  '44px',
        12:  '48px',
        14:  '56px',
        16:  '64px',
        18:  '72px',
        20:  '80px',
        24:  '96px',
      },

      /* --- Border radius (small, consistent — 6-8px, NOT pill/large) --- */
      borderRadius: {
        sm:      '4px',
        DEFAULT: '6px',
        md:      '8px',
        lg:      '10px',
        xl:      '12px',
        full:    '9999px',
      },

      /* --- Shadows (hairline/minimal — overlays only) --- */
      boxShadow: {
        xs:      '0 1px 2px 0 rgb(0 0 0 / 0.03)',
        sm:      '0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.03)',
        DEFAULT: '0 2px 6px -1px rgb(0 0 0 / 0.05), 0 1px 3px -1px rgb(0 0 0 / 0.03)',
        md:      '0 4px 12px -2px rgb(0 0 0 / 0.06), 0 2px 4px -2px rgb(0 0 0 / 0.04)',
        overlay: '0 8px 24px -4px rgb(0 0 0 / 0.10), 0 4px 8px -4px rgb(0 0 0 / 0.06)',
        none:    'none',
      },

      /* --- Ring (focus-visible) --- */
      ringWidth: {
        DEFAULT: '2px',
      },
      ringOffsetWidth: {
        DEFAULT: '2px',
      },

      /* --- Motion tokens (120-180ms, ease-out — functional only) --- */
      transitionDuration: {
        fast:    '120ms',
        DEFAULT: '150ms',
        slow:    '180ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },

      /* --- Animation (reduced-motion safe) --- */
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          from: { opacity: '0', transform: 'translateY(-4px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in':    'fade-in 150ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-up':   'slide-up 150ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-down': 'slide-down 150ms cubic-bezier(0.16, 1, 0.3, 1)',
      },

      /* --- Layout --- */
      maxWidth: {
        content: '1100px',
        prose:   '65ch',
      },
    },
  },
  plugins: [],
};
