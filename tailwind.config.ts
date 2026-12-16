import type { Config } from "tailwindcss";

/**
 * FlowForge design language — Linear-inspired: layered near-black
 * surfaces, hairline borders (white/black at 7%), 13px UI text,
 * one lime accent used sparingly. No gradients or glow.
 * Palette lives in CSS variables (globals.css) so the light theme
 * swaps the same tokens.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        sidebar: "rgb(var(--c-sidebar) / <alpha-value>)",
        panel: "rgb(var(--c-panel) / <alpha-value>)",
        raise: "rgb(var(--c-raise) / <alpha-value>)",
        // Hairline: --c-line is pure white (dark) / near-black (light),
        // always rendered at 7% so every border stays a whisper.
        line: "rgb(var(--c-line) / 0.07)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          soft: "rgb(var(--c-ink-soft) / <alpha-value>)",
          muted: "rgb(var(--c-ink-muted) / <alpha-value>)",
          faint: "rgb(var(--c-ink-faint) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "#B4F224",
          dim: "rgba(180, 242, 36, 0.08)",
        },
        danger: "rgb(var(--c-danger) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-system", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        panel: "var(--shadow-card)",
        modal: "var(--shadow-pop)",
      },
    },
  },
  plugins: [],
};

export default config;
