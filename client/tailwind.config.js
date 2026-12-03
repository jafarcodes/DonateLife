/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#C91F32', dark: '#A3182A', light: '#E0485A' },
        navy: { DEFAULT: '#172235', light: '#26364f' },
        blush: { DEFAULT: '#FDE8EB', dark: '#F9CDD3' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'] },
      boxShadow: { card: '0 8px 30px rgba(23,34,53,0.08)', glow: '0 10px 30px rgba(201,31,50,0.30)' },
    },
  },
  plugins: [],
};
