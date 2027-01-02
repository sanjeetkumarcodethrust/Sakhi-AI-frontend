import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FCFAF5',
        paper: '#FFFDF9',
        blush: '#FBE7DB',
        peach: '#FFE7D8',
        lavender: '#EEE6FF',
        mint: '#E5F5EF',
        rose: '#C34640',
        berry: '#76283E',
        moss: '#346653',
        ink: '#36212B',
      },
      boxShadow: {
        soft: '0 12px 34px rgba(54, 33, 43, 0.075)',
      },
      backgroundImage: {
        'hero-radial': 'radial-gradient(circle at top left, rgba(252, 227, 234, 0.92), transparent 30%), radial-gradient(circle at top right, rgba(238, 230, 255, 0.85), transparent 28%), radial-gradient(circle at 65% 20%, rgba(229, 245, 239, 0.7), transparent 24%), linear-gradient(180deg, #FFFCFA 0%, #FFF7FB 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
