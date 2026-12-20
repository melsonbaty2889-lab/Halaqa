/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
      },
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
        sans: ['Cairo', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      colors: {
        /* Direct Scale */
        dark: {
          bg: 'var(--bg-dark)',
          card: 'var(--surface-card)',
          dropdown: 'var(--surface-dropdown)',
          input: 'var(--surface-input)',
          google: 'var(--surface-google)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          glow: 'var(--primary-glow)',
          btnStart: 'var(--primary-btn-start)',
          btnEnd: 'var(--primary-btn-end)',
        },
        brandEmerald: {
          DEFAULT: 'var(--emerald-text)',
          bg: 'var(--emerald-bg)',
          border: 'var(--emerald-border)',
          dark: 'var(--emerald-dark)',
          light: 'var(--emerald-light)',
          glow: 'var(--emerald-radial-glow)',
        },
        appText: {
          main: 'var(--text-main)',
          sub: 'var(--text-sub)',
          muted: 'var(--text-muted)',
        },
        appBorder: {
          card: 'var(--border-card)',
          input: 'var(--border-input)',
          hover: 'var(--border-hover)',
        },
        appError: 'var(--error)',

        /* Semantic Tokens Layer */
        semantic: {
          bgPage: 'var(--color-bg-page)',
          bgMain: 'var(--color-bg-page)',
          bgCard: 'var(--color-surface-card)',
          bgMuted: 'var(--color-surface-secondary)',
          card: 'var(--color-surface-card)',
          surfaceCard: 'var(--color-surface-card)',
          surfaceDropdown: 'var(--color-surface-dropdown)',
          surfaceInput: 'var(--color-surface-input)',
          surfaceSecondary: 'var(--color-surface-secondary)',
          surfacePrimary: 'var(--color-surface-card)',
          surfaceBackground: 'var(--color-bg-page)',
          surfaceHover: 'var(--color-border-hover)',
          actionPrimary: 'var(--color-action-primary)',
          actionPrimaryHover: 'var(--color-action-primary-hover)',
          actionPrimaryGlow: 'var(--color-action-primary-glow)',
          actionDanger: 'var(--color-danger)',
          success: 'var(--color-success)',
          successBg: 'var(--color-success-bg)',
          successBorder: 'var(--color-success-border)',
          warning: 'var(--color-warning)',
          warningBg: 'var(--color-warning-bg)',
          info: 'var(--color-info)',
          danger: 'var(--color-danger)',
          error: 'var(--color-danger)',
          dangerBg: 'var(--color-danger-bg)',
          textPrimary: 'var(--color-text-primary)',
          textSecondary: 'var(--color-text-secondary)',
          textMuted: 'var(--color-text-muted)',
          textOnAction: 'var(--color-text-primary)',
          borderCard: 'var(--color-border-card)',
          borderInput: 'var(--color-border-input)',
          borderHover: 'var(--color-border-hover)',
        },
      },
      boxShadow: {
        main: 'var(--shadow-main)',
      },
    },
  },
  plugins: [],
};
