/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'canvas-bg': '#2a2a2e',
        'panel-bg': '#252529',
        'accent': '#6366f1',
        'accent-hover': '#818cf8',
      },
    },
  },
  plugins: [],
};
