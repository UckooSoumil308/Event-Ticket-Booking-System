import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0A0D',
        surface: '#141419',
        surfaceElevated: '#1A1A22',
        borderSubtle: '#23232D',
        coral: '#FF4D3D',
        magenta: '#E94057',
        plum: '#8A2387',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 36px -6px rgba(255, 77, 61, 0.35)',
        'glow-magenta': '0 0 60px -10px rgba(233, 64, 87, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
