import type { Config } from "tailwindcss";

/**
 * FlowForge UI v3 — dark-first, near-black monochrome with one electric
 * lime accent. Flat surfaces, 1px borders, no gradients or glow.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Palette lives in CSS variables (globals.css): dark is the
        // default, [data-theme="light"] swaps the same tokens.
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        panel: "rgb(var(--c-panel) / <alpha-value>)",
        raise: "rgb(var(--c-raise) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          soft: "rgb(var(--c-ink-soft) / <alpha-value>)",
          muted: "rgb(var(--c-ink-muted) / <alpha-value>)",
          faint: "rgb(var(--c-ink-faint) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "#B4F224",
          // Lime at 8% — the only tinted fill in the system.
          dim: "rgba(180, 242, 36, 0.10)",
        },
        danger: "rgb(var(--c-danger) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-system", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        panel: "0 1px 2px rgba(0,0,0,0.4)",
        modal: "0 24px 64px -16px rgba(0,0,0,0.7), 0 2px 8px rgba(0,0,0,0.5)",
      },
    },
  },
  plugins: [],
};

export default config;
