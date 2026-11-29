/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        papel: 'var(--papel)', superficie: 'var(--superficie)', tinta: 'var(--tinta)',
        tenue: 'var(--tenue)', linea: 'var(--linea)', acento: 'var(--acento)', cobalto: 'var(--cobalto)', suave: 'var(--suave)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Onest', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
