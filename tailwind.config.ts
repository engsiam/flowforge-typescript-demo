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
        canvas: "#08090A",
        panel: "#0E0F11",
        raise: "#16171B",
        line: "#212228",
        ink: {
          DEFAULT: "#F7F8F8",
          soft: "#D0D3D8",
          muted: "#8A8F98",
          faint: "#62666D",
        },
        accent: {
          DEFAULT: "#B4F224",
          // Lime at 8% — the only tinted fill in the system.
          dim: "rgba(180, 242, 36, 0.08)",
        },
        danger: "#F97066",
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
