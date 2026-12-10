import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./index.html",
    "./components/**/*.{ts,tsx}",
    "./assets/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#1d3b2a",
          deep: "#13291d",
          soft: "#264a35",
        },
        cream: {
          DEFAULT: "#f2e9d8",
          warm: "#f7f0e2",
          muted: "#e6d9bf",
        },
        rose: {
          DEFAULT: "#d4838f",
          ink: "#9b3e55",
        },
        ink: "#1a2a20",
      },
      fontFamily: {
        serif: ["Fraunces", "Georgia", "serif"],
        sans: ["Jost", "Helvetica Neue", "Arial", "sans-serif"],
      },
      borderRadius: {
        editorial: "4px",
        card: "6px",
      },
    },
  },
  plugins: [],
};

export default config;
