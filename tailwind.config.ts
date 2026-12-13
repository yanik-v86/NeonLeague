import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: 'rgb(var(--color-void) / <alpha-value>)',
        abyss: 'rgb(var(--color-abyss) / <alpha-value>)',
        panel: 'rgb(var(--color-panel) / <alpha-value>)',
        white: 'rgb(var(--color-white) / <alpha-value>)',
        slate: {
          100: 'rgb(var(--slate-100) / <alpha-value>)',
          200: 'rgb(var(--slate-200) / <alpha-value>)',
          300: 'rgb(var(--slate-300) / <alpha-value>)',
          400: 'rgb(var(--slate-400) / <alpha-value>)',
          500: 'rgb(var(--slate-500) / <alpha-value>)',
          600: 'rgb(var(--slate-600) / <alpha-value>)'
        },
        cyan: {
          DEFAULT: 'rgb(var(--cyan) / <alpha-value>)',
          50: 'rgb(var(--cyan-50) / <alpha-value>)',
          100: 'rgb(var(--cyan-100) / <alpha-value>)',
          200: 'rgb(var(--cyan-200) / <alpha-value>)',
          300: 'rgb(var(--cyan-300) / <alpha-value>)',
          400: 'rgb(var(--cyan-400) / <alpha-value>)',
          500: 'rgb(var(--cyan-500) / <alpha-value>)',
          600: 'rgb(var(--cyan-600) / <alpha-value>)',
          700: 'rgb(var(--cyan-700) / <alpha-value>)'
        },
        magenta: {
          DEFAULT: 'rgb(var(--magenta) / <alpha-value>)',
          300: 'rgb(var(--magenta-300) / <alpha-value>)',
          400: 'rgb(var(--magenta-400) / <alpha-value>)',
          500: 'rgb(var(--magenta-500) / <alpha-value>)',
          600: 'rgb(var(--magenta-600) / <alpha-value>)'
        },
        lime: {
          DEFAULT: 'rgb(var(--lime) / <alpha-value>)',
          300: 'rgb(var(--lime-300) / <alpha-value>)',
          400: 'rgb(var(--lime-400) / <alpha-value>)',
          500: 'rgb(var(--lime-500) / <alpha-value>)'
        },
        rose: {
          300: 'rgb(var(--rose-300) / <alpha-value>)',
          400: 'rgb(var(--rose-400) / <alpha-value>)',
          500: 'rgb(var(--rose-500) / <alpha-value>)'
        },
        amber: {
          200: 'rgb(var(--amber-200) / <alpha-value>)',
          300: 'rgb(var(--amber-300) / <alpha-value>)'
        },
        ember: '#fb923c'
      },
      // Orbitron and Rajdhani ship Latin glyphs only, so Cyrillic text would
      // otherwise fall back to the OS UI font. The second family in each stack
      // covers Cyrillic through its own unicode-range subset.
      fontFamily: {
        display: ['Orbitron', '"Russo One"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: [
          'Rajdhani',
          '"Exo 2 Variable"',
          'ui-sans-serif',
          'system-ui',
          'sans-serif'
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
      },
      boxShadow: {
        neon: '0 0 24px rgba(34, 211, 238, 0.15), inset 0 0 24px rgba(34, 211, 238, 0.04)',
        'neon-strong': '0 0 40px rgba(34, 211, 238, 0.28)',
        magenta: '0 0 30px rgba(232, 121, 249, 0.18)'
      },
      backgroundImage: {
        grid: 'var(--grid-image)',
        'radial-glow': 'var(--radial-glow)'
      },
      animation: {
        'pulse-dot': 'pulseDot 1.6s ease-in-out infinite',
        'scan': 'scan 7s linear infinite',
        'float': 'float 7s ease-in-out infinite',
        'glitch': 'glitch 3.6s steps(2, end) infinite',
        'shimmer': 'shimmer 2.4s linear infinite',
        'bar': 'bar 1.2s cubic-bezier(0.22, 1, 0.36, 1) both',
        'rise': 'rise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'ticker': 'ticker 32s linear infinite'
      },
      keyframes: {
        pulseDot: {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgb(var(--cyan) / 0.6)' },
          '50%': { opacity: '0.55', boxShadow: '0 0 0 7px rgb(var(--cyan) / 0)' }
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' }
        },
        float: {
          '0%, 100%': { transform: 'translate3d(0,0,0)' },
          '50%': { transform: 'translate3d(0,-12px,0)' }
        },
        glitch: {
          '0%, 92%, 100%': { transform: 'translate(0)' },
          '93%': { transform: 'translate(-2px, 1px)' },
          '95%': { transform: 'translate(2px, -1px)' },
          '97%': { transform: 'translate(-1px, -1px)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        },
        bar: {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' }
        },
        rise: {
          from: { opacity: '0', transform: 'translateY(18px)' },
          to: { opacity: '1', transform: 'translateY(0)' }
        },
        ticker: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' }
        }
      }
    }
  },
  plugins: []
}

export default config
