/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        handwriting: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      colors: {
        'midnyt-dark': '#08090D',
        'midnyt-gold': '#C6A76B',
        'paper': '#11131A',
        'midnyt-blue': '#151A2E',
        'midnyt-ivory': '#F1EBDD',
        'midnyt-lavender': '#A69ACB',
      }
    },
  },
  plugins: [],
}
