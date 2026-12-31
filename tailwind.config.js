/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        obsidian: {
          bg: '#070e18',
          header: '#090f1a',
          card: '#101a29',
          cardAlt: '#0e1826',
          elevated: '#111d2d',
          hover: '#182638',
          border: '#223043',
          controlBorder: '#2b394c',
          divider: '#1d2a3a',
        },
        ink: {
          primary: '#f3f7fc',
          secondary: '#adbbce',
          muted: '#93a4bb',
        },
        accent: {
          cyan: '#4be1d2',
          cyanLine: '#42e2cd',
          green: '#51dbad',
          red: '#ff9c92',
          violet: '#aa90ff',
          blue: '#66acff',
          amber: '#ffc17a',
        },
      },
      boxShadow: {
        card: '0 8px 28px rgba(3, 8, 16, 0.42)',
        'card-hover': '0 14px 36px rgba(2, 7, 15, 0.62)',
        'cyan-glow': '0 0 18px rgba(75, 225, 210, 0.35)',
        drawer: '-12px 0 42px rgba(2, 7, 15, 0.72)',
      },
      borderRadius: {
        panel: '17px',
        control: '10px',
      },
    },
  },
  plugins: [],
}
