/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        graphite: '#121212',
        graphite2: '#181818',
        panel: '#141414',
        line: '#2C2C2C',
        linesoft: '#212121',
        bone: '#EAEAE6',
        muted: '#8A8A82',
        dim: '#5E5E58',
        orange: '#FF4500',
        signal: '#B8F135',
      },
      fontFamily: {
        sans: ['Space Grotesk', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        none: '0px',
        DEFAULT: '0px',
        sm: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        full: '0px',
      },
      boxShadow: {
        none: 'none',
        DEFAULT: 'none',
      },
      letterSpacing: {
        label: '0.18em',
        technical: '0.08em',
      },
      transitionDuration: {
        120: '120ms',
      },
    },
  },
  plugins: [],
}
