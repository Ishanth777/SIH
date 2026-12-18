/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './context/**/*.{js,ts,jsx,tsx,mdx}',
    './data/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0E2150',
          light: '#1A3470',
          dark: '#081435',
          50: '#EEF2FA',
          100: '#D6E0F5',
          200: '#ADC1EB',
          300: '#84A2E0',
          400: '#5278C7',
          500: '#2A4E9E',
          600: '#1A3470',
          700: '#13285C',
          800: '#0E2150',
          900: '#081435',
          950: '#040B1F',
        },
        brand: {
          green: {
            DEFAULT: '#059669',
            dark: '#047857',
            light: '#D1FAE5',
          },
        },
        surface: {
          DEFAULT: '#F8FAFC',
          shell: '#F1F5F9',
        },
        ink: {
          primary: '#0D1829',
          secondary: '#475569',
          muted: '#4E5D73',
        },
        border: {
          subtle: '#E2E8F0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      spacing: {
        0.2: '0.05rem',
      },
      scale: {
        115: '1.15',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(13, 24, 41, 0.05)',
        card: '0 1px 3px rgba(0,0,0,0.06)',
        'card-hover': '0 8px 24px rgba(14,33,80,0.08)',
        'navy-btn': '0 4px 14px rgba(14,33,80,0.25)',
        'green-btn': '0 4px 14px rgba(5,150,105,0.30)',
      },
      transitionTimingFunction: {
        DEFAULT: 'ease',
      },
      transitionDuration: {
        DEFAULT: '180ms',
        180: '180ms',
      },
    },
  },
  plugins: [],
};
