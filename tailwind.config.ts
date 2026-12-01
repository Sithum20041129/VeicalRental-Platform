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
        brand: {
          DEFAULT: "#F5B700",
          hover: "#E0A600",
          soft: "#FEF6D8",
          foreground: "#141923",
        },
        charcoal: {
          DEFAULT: "#141923",
          deep: "#0D1118",
          muted: "#1E2533",
        },
        primary: {
          DEFAULT: "#B45309",
          hover: "#92400E",
          foreground: "#FFFFFF",
        },
        cta: {
          DEFAULT: "#F5B700",
          hover: "#E0A600",
          foreground: "#141923",
        },
        warning: {
          DEFAULT: "#B45309",
          bg: "#FEF6D8",
          border: "#F3D67B",
        },
        danger: {
          DEFAULT: "#DC2626",
          bg: "#FEF2F2",
        },
        surface: "#F8F9FB",
        card: "#FFFFFF",
        raised: "#F1F3F6",
        ink: {
          DEFAULT: "#111827",
          secondary: "#4B5563",
          muted: "#6B7280",
        },
        border: "#E5E7EB",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        heading: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "16px",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
