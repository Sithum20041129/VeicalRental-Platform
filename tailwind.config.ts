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
          DEFAULT: "#0F5C5C",
          hover: "#0B4646",
          foreground: "#FFFFFF",
        },
        cta: {
          DEFAULT: "#0F5C5C",
          hover: "#0B4646",
          foreground: "#FFFFFF",
        },
        warning: {
          DEFAULT: "#B45309",
          bg: "#FEF8EC",
          border: "#E9D2A6",
        },
        danger: {
          DEFAULT: "#DC2626",
          bg: "#FEF2F2",
        },
        surface: "#F7F4EE",
        card: "#FDFBF7",
        raised: "#EFE9DF",
        ink: {
          DEFAULT: "#1F1B16",
          secondary: "#5E554A",
          muted: "#7B7266",
        },
        border: "#E5DFD4",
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
