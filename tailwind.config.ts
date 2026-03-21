import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: '#111111',
        'surface-hover': '#1a1a1a',
        border: '#333333',
        accent: '#3b82f6',
        'accent-hover': '#2563eb',
      },
    },
  },
  plugins: [],
};

export default config;

