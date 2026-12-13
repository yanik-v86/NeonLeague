import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#04060d',
        abyss: '#070b16',
        panel: '#0b1120',
        cyan: {
          DEFAULT: '#22d3ee',
          50: '#ecfeff',
          100: '#cffafe',
          200: '#a5f3fc',
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
          700: '#0e7490'
        },
        magenta: {
          DEFAULT: '#e879f9',
          300: '#f0abfc',
          400: '#e879f9',
          500: '#d946ef',
          600: '#c026d3'
        },
        lime: {
          DEFAULT: '#a3e635',
          300: '#bef264',
          400: '#a3e635',
          500: '#84cc16'
        },
        ember: '#fb923c'
      },
      fontFamily: {
        display: ['Orbitron', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Rajdhani', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
      },
      boxShadow: {
        neon: '0 0 24px rgba(34, 211, 238, 0.15), inset 0 0 24px rgba(34, 211, 238, 0.04)',
        'neon-strong': '0 0 40px rgba(34, 211, 238, 0.28)',
        magenta: '0 0 30px rgba(232, 121, 249, 0.18)'
      },
      backgroundImage: {
        grid: 'linear-gradient(rgba(34,211,238,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.055) 1px, transparent 1px)',
        'radial-glow':
          'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(34,211,238,0.18), transparent 60%), radial-gradient(ellipse 60% 40% at 85% 110%, rgba(232,121,249,0.12), transparent 60%)'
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
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(34,211,238,0.6)' },
          '50%': { opacity: '0.55', boxShadow: '0 0 0 7px rgba(34,211,238,0)' }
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
