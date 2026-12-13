/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        paper: '#F4F2EE',
        surface: '#FFFFFF',
        ink: { DEFAULT: '#1B1D1F', soft: '#5E6369' },
        line: '#E2DED7',
        accent: { DEFAULT: '#1F5EFF', soft: '#E4ECFF' },
        danger: { DEFAULT: '#D93838', soft: '#FDECEC' },
        night: { DEFAULT: '#0E0F11', surface: '#1C1E22' },
      },
      borderRadius: { sm: '8px', md: '14px', lg: '22px' },
    },
  },
  plugins: [],
};
