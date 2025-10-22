/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        'adh-blue': '#00426A',
        'adh-magenta': '#D00070',
        'adh-green': '#97D700',
        'adh-mint': '#7AE1BF',
        'adh-bg': '#E7ECF0',
        'adh-ink': '#101820',
        'adh-soft-ink': '#333132'
      },
      fontFamily: {
        sans: ['Lato', 'system-ui', 'Segoe UI', 'Helvetica', 'Arial', 'sans-serif'],
        heading: ['Lato', 'system-ui', 'Segoe UI', 'Helvetica', 'Arial', 'sans-serif']
      },
      boxShadow: {
        'card': '0 8px 24px rgba(0,0,0,0.08)'
      },
      borderRadius: {
        '2xl': '1rem'
      }
    },
  },
  plugins: [],
}
