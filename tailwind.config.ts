import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#070d1a",
          900: "#0b1220",
          850: "#0f1930",
          800: "#13203c",
          700: "#1b2c50",
          600: "#273d6b",
        },
        accent: {
          300: "#5eead4",
          400: "#2dd4bf",
          500: "#14b8a6",
        },
        violet2: "#8b5cf6",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-system", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        card: "0 18px 45px -18px rgba(0,0,0,0.65)",
        glow: "0 0 0 1px rgba(45,212,191,0.25), 0 12px 40px -12px rgba(45,212,191,0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
