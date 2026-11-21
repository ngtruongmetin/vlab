/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172a25",
        paper: "#f6f5f0",
        moss: "#315b4c",
        terracotta: "#ae4d36",
        sky: { DEFAULT: "#315b4c", 100: "#dce7df" },
        mist: "#edf2ed",
        leaf: "#315b4c",
      },
      fontFamily: { sans: ["Be Vietnam Pro", "system-ui", "sans-serif"], serif: ["Source Serif 4", "Georgia", "serif"] },
    },
  },
  plugins: [],
}
