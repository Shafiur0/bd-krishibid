/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1D9E75",
          dark: "#0F6E56",
        },
        accent: "#F5A623",
        bg: "#F0FBF6",
        brand: {
          50: "#f0fdf4",
          100: "#dcfce7",
          500: "#1D9E75",
          600: "#0F6E56",
          700: "#0b523f",
          800: "#073529",
        },
      },
      fontFamily: {
        bangla: ["'Hind Siliguri'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
