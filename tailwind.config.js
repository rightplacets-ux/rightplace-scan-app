/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        arabic: ['var(--font-arabic)', 'Segoe UI', 'Tahoma', 'Arial', 'sans-serif'],
      },
      colors: {
        workspace: '#F5FAF7',
        brand: {
          50: '#E4F3EC',
          100: '#CDE9D9',
          500: '#31A967',
          600: '#039844',
          700: '#1B5E2B',
          900: '#164B24',
        },
        slate: {
          900: '#17231B',
          950: '#0A100C',
        },
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
      },
      minHeight: {
        48: '1.5rem',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(3 152 68 / 0.06)',
        soft: '0 4px 20px -4px rgba(0, 0, 0, 0.08)',
        card: '0 6px 30px -6px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
}
