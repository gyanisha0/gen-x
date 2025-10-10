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
        primary: {
          black: '#000000',
          green: '#10B981',
          orange: '#F59E0B',
        },
        border: 'rgba(255, 255, 255, 0.1)', // Add this line
      },
      borderColor: {
        DEFAULT: 'rgba(255, 255, 255, 0.1)', // This creates border-border
      },
    },
  },
  plugins: [],
};

export default config;
