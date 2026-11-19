/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#153046",
        sky: { DEFAULT: "#1268b3", 100: "#dbeefb" },
        mist: "#eef6fb",
        leaf: "#198754",
      },
      fontFamily: { sans: ["Be Vietnam Pro", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
}
