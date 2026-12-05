/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#edf7f3',
          100: '#d7eee5',
          500: '#16a078',
          600: '#0f7a59',
          700: '#0b674b',
          900: '#064734',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(23, 26, 31, 0.05)',
      },
    },
  },
  plugins: [],
}
