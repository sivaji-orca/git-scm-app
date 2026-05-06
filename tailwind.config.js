/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/src/**/*.{js,ts,jsx,tsx}', './src/renderer/index.html'],
  theme: {
    extend: {
      colors: {
        git: {
          bg:      '#0A0B0F',
          bar:     '#0D0F14',
          sidebar: '#0F1117',
          surface: '#13151D',
          panel:   '#171923',
          border:  '#1E2130',
          text:    '#7A8099',
          muted:   '#4A5068',
          white:   '#E4E6F0',
          amber:   '#F59E0B'
        }
      },
      keyframes: {
        'fade-in': { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'translateY(0)' } }
      },
      animation: {
        'fade-in': 'fade-in 0.18s ease-out'
      }
    }
  },
  plugins: []
}
