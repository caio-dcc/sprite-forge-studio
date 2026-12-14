import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#161616',
        foreground: '#FBFBFB',
        border: 'rgba(251,251,251,0.14)',
        muted: 'rgba(251,251,251,0.08)',
        'muted-foreground': 'rgba(251,251,251,0.4)',
        accent: 'rgba(251,251,251,0.08)',
        'accent-foreground': '#FBFBFB',
        primary: '#FBFBFB',
        'primary-foreground': '#161616',
        ring: 'rgba(251,251,251,0.5)'
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem'
      }
    }
  },
  plugins: []
} satisfies Config
