import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        lilac: {
          50: "#fcf7fc",
          100: "#f6ecf6",
          200: "#ecd5ec",
          300: "#dab1da",
          400: "#c992c9",
          500: "#af6faf",
          600: "#8d518d",
          700: "#6f3d6f",
          800: "#512b51",
          900: "#371c37",
          950: "#241224",
        },
        brand: {
          50: "#fcf7fc",
          100: "#f6ecf6",
          200: "#ecd5ec",
          300: "#dab1da",
          400: "#c992c9",
          500: "#af6faf",
          600: "#8d518d",
          700: "#6f3d6f",
          800: "#512b51",
          900: "#371c37",
          950: "#241224",
        },
      },
    },
  },
  plugins: [],
};
export default config;
