import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Ko'k brend (zamonaviy akademik uslub): 600 — asosiy, 900 — navy
        brand: { 50:'#eef3ff',100:'#dde7ff',200:'#c0d2ff',300:'#93b0fb',400:'#5f8bf5',500:'#2d66f0',600:'#0046e0',700:'#0039bc',800:'#0a1a5c',900:'#020b3a',950:'#01061f' },
        lime: { DEFAULT:'#c6ff3d', 300:'#d4ff6b', 400:'#c6ff3d', 500:'#a8e01f' },
        line: '#e3e8f7',
        muted: '#5b6785',
        gold: { 50:'#fbf6ea',100:'#f3e6c4',200:'#e8d093',300:'#d9b261',400:'#c89a40',500:'#b2812f',600:'#8f6525',700:'#6f4e1f',800:'#573e1b',900:'#3c2a14' },
        ink: '#020b3a',
        paper: '#f6f8fe',
      },
      borderRadius: { '4xl': '2rem', card: '18px' },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0) rotate(0deg)' }, '50%': { transform: 'translateY(-14px) rotate(6deg)' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        'spin-slow': 'spin-slow 40s linear infinite',
      },
    },
  },
  plugins: [],
};
export default config;
