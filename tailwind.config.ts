import type { Config } from "tailwindcss";

/**
 * El diseño vive sobre todo en tokens CSS en `app/globals.css` (portados del
 * prototipo). Tailwind se usa para utilidades puntuales y expone los mismos
 * tokens como colores/ fuentes para no duplicar valores.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        ink: "var(--ink)",
        "ink-soft": "var(--ink-soft)",
        "ink-mute": "var(--ink-mute)",
        line: "var(--line)",
        "line-2": "var(--line-2)",
        primary: "var(--primary)",
        "primary-dark": "var(--primary-dark)",
        "primary-soft": "var(--primary-soft)",
        critical: "var(--critical)",
        warn: "var(--warn)",
        good: "var(--good)",
      },
      fontFamily: {
        display: "var(--fd)",
        body: "var(--fb)",
      },
    },
  },
  plugins: [],
};

export default config;
