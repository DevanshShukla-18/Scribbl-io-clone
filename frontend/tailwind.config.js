/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', '"Nunito"', 'ui-rounded', 'system-ui', 'sans-serif'],
        body: ['"Nunito"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        arena: {
          950: '#0f1229',
          900: '#161a3b',
          800: '#1e2452',
          700: '#2a326d',
        },
        brand: {
          sky: '#38bdf8',
          indigo: '#6366f1',
          violet: '#8b5cf6',
          pink: '#ec4899',
          amber: '#f59e0b',
          emerald: '#10b981',
          coral: '#fb7185',
        },
      },
      boxShadow: {
        game: '0 6px 0 rgba(15, 18, 41, 0.35)',
        'btn-primary': '0 4px 0 #3730a3',
        'btn-emerald': '0 4px 0 #047857',
        'btn-amber': '0 4px 0 #b45309',
        'btn-pink': '0 4px 0 #be185d',
        'btn-slate': '0 4px 0 #334155',
        'canvas-frame': '0 12px 35px -8px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
