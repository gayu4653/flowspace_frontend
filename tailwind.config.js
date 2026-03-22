/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#7B5CFA",
        sidebar: "#1E1E2E",
        accent:  "#FF6B6B",
        success: "#22C55E",
        surface: "#F6F5F8",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
