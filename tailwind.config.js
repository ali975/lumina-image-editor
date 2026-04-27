/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ui: {
          900: '#1e1e1e', // App Background
          800: '#252526', // Panels
          700: '#2d2d30', // Borders, hover states
          600: '#3e3e42', // Selected, active items
          500: '#007acc', // Accent brand color
          400: '#0098ff', // Accent hover
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}
