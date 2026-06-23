import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#FBFAF7",
        surface: { DEFAULT: "#FFFFFF", sunken: "#F4F2ED" },
        border: { DEFAULT: "#E7E3DA", strong: "#D6D1C4" },
        ink: { DEFAULT: "#1A1A18", secondary: "#56524B", muted: "#8A857B" },
        accent: { DEFAULT: "#2E4374", hover: "#243358", wash: "#EAECF4" },
        positive: "#3F6B52",
        warning: "#9A6B3F",
        map: {
          water: "#FBFAF7",
          land: "#F0EDE5",
          stroke: "#DAD5C9",
          hover: "#E8E4D9",
        },
        domain: {
          "drug-discovery": "#6E5A9E",
          genomics: "#9A5A8E",
          materials: "#A8654A",
          chemistry: "#B98A3E",
          climate: "#5C8A5A",
          agriculture: "#7A9A4E",
          physics: "#3F7E86",
          astronomy: "#46618F",
          neuroscience: "#8A5566",
          robotics: "#5E6B73",
          math: "#7E7250",
          "earth-science": "#4E7C6B",
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', "Georgia", "serif"],
        sans: ['var(--font-sans)', "system-ui", "sans-serif"],
        mono: ['var(--font-mono)', "ui-monospace", "monospace"],
      },
      borderRadius: { sm: "3px", md: "6px", lg: "8px" },
      boxShadow: {
        float:
          "0 1px 2px rgba(26,26,24,0.06), 0 4px 12px rgba(26,26,24,0.08)",
      },
      letterSpacing: { label: "0.08em" },
      transitionTimingFunction: { out: "cubic-bezier(0.2, 0, 0, 1)" },
    },
  },
  plugins: [],
};

export default config;
