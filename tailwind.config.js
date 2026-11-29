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
          primary: '#1A4D3E',
          dark: '#0A3426',
          mint: '#E1EEE7',
          mintLight: '#E8EDE9',
          lightOnDark: '#E7FFFB',
          emerald: '#1B6B3A',
        },
        alert: {
          cream: '#FFF4E6',
          orange: '#F67901',
          orangeText: '#D77009',
          red: '#B62F2C',
          crimson: '#B91C1C',
        },
        neutral: {
          bg: '#F0F1F3',
          card: '#FFFFFF',
          border: '#E3E5E7',
          textMain: '#111F1A',
          textMuted: '#5A605C',
          textSubtle: '#68706C',
        }
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
