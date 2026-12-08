import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#2D2A2B",
          secondary: "#C45C7A",
          accent: "#A84A66",
          background: "#FFF0F5",
          muted: "#FFF8F4",
          border: "#F0D6E0",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["Georgia", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
