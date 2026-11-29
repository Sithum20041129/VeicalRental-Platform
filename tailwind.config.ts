import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1E40AF",
          hover: "#1E3A8A",
          foreground: "#FFFFFF",
        },
        cta: {
          DEFAULT: "#059669",
          hover: "#047857",
          foreground: "#FFFFFF",
        },
        warning: {
          DEFAULT: "#D97706",
          bg: "#FFFBEB",
          border: "#FCD34D",
        },
        danger: {
          DEFAULT: "#DC2626",
          bg: "#FEF2F2",
        },
        surface: "#F8FAFC",
        ink: "#0F172A",
        border: "#E2E8F0",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        heading: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "14px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
