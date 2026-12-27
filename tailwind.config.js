/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), surface: v("surface"), line: v("line"), ink: v("ink"), muted: v("muted"),
        petrol: v("petrol"), lamp: v("lamp"), "lamp-ink": v("lamp-ink"),
        // Only ever used for SOS and emergency calls.
        sos: v("sos"),
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', "system-ui", "sans-serif"],
        display: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
      },
    },
  },
};
