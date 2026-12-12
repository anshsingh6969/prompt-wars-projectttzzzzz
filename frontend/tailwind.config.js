/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#101819',
          light: '#162224',
          lighter: '#1C2B2E',
        },
        forest: {
          DEFAULT: '#19352F',
          light: '#22473F',
          dark: '#122622',
        },
        science: {
          DEFAULT: '#A8D96C',
          bright: '#BCE884',
          muted: '#7DA84C',
        },
        cyanlab: {
          DEFAULT: '#53D4DE',
          bright: '#7CE4EC',
          muted: '#3899A1',
        },
        parchment: {
          DEFAULT: '#D8D2B5',
          light: '#EAE6D3',
          dark: '#B5AE8E',
        },
        amberlab: {
          DEFAULT: '#E8A64D',
          bright: '#F4BE72',
          muted: '#B87D2F',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', '"Rajdhani"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
        note: ['"Caveat"', '"Patrick Hand"', 'cursive'],
      },
      backgroundImage: {
        'blueprint-grid':
          'linear-gradient(to right, rgba(83, 212, 222, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(83, 212, 222, 0.06) 1px, transparent 1px)',
        'parchment-texture':
          'radial-gradient(circle at 20% 20%, rgba(216, 210, 181, 0.08) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(168, 217, 108, 0.05) 0%, transparent 50%)',
      },
      backgroundSize: {
        blueprint: '28px 28px',
      },
      keyframes: {
        'reactor-spin': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'reactor-spin-reverse': {
          '0%': { transform: 'rotate(360deg)' },
          '100%': { transform: 'rotate(0deg)' },
        },
        'reactor-pulse': {
          '0%, 100%': { opacity: '0.55', transform: 'scale(0.98)' },
          '50%': { opacity: '1', transform: 'scale(1.03)' },
        },
        'float-subtle': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-4px)' },
        },
      },
      animation: {
        'reactor-spin': 'reactor-spin 16s linear infinite',
        'reactor-spin-fast': 'reactor-spin 5s linear infinite',
        'reactor-spin-reverse': 'reactor-spin-reverse 11s linear infinite',
        'reactor-pulse': 'reactor-pulse 3s ease-in-out infinite',
        'float-subtle': 'float-subtle 4.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
