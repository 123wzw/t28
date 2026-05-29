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
        primary: {
          bg: "#0F1117",
          secondary: "#1A1D27",
          card: "#1E2130",
        },
        accent: "#3B82F6",
        status: {
          healthy: "#10B981",
          warning: "#F59E0B",
          error: "#EF4444",
        },
        text: {
          primary: "#E2E8F0",
          secondary: "#94A3B8",
        },
        border: "#2D3348",
      },
    },
  },
  plugins: [],
};
