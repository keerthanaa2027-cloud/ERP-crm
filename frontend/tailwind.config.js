/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          600: '#3854e0',
          700: '#2c40b3',
        },
      },
    },
  },
  plugins: [],
};
