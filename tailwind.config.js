/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    screens: {
      sm: '600px',
      md: '768px',
      lg: '1025px',
      xl: '1280px',
    },
    extend: {
      colors: {
        navy: '#1F3A5F',
        'navy-dark': '#162B47',
        teal: '#0B7A6B',
        'teal-dark': '#085E52',
        cloud: '#F5F7FA',
        ink: '#1B2430',
        slate: '#5B6B7F',
        success: '#1E7B45',
        amber: '#F2A93B',
        danger: '#C62F2F',
      },
      fontFamily: {
        heading: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(27, 36, 48, 0.05)',
      },
    },
  },
  plugins: [],
};
