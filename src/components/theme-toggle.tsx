'use client'

import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'neon-league-theme'

type Theme = 'dark' | 'light'

function readTheme(): Theme {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    setTheme(readTheme())
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    document.documentElement.dataset.theme = next
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage can be unavailable in private browsing or embedded frames.
    }
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', next === 'light' ? '#eff4fb' : '#04060d')
    }
  }

  const label = theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        'inline-flex shrink-0 items-center justify-center border border-white/10 bg-white/[0.02] text-slate-400 transition hover:border-cyan/40 hover:text-cyan',
        className || 'h-9 w-9'
      )}
      title={label}
      aria-label={label}
      aria-pressed={theme === 'light'}
    >
      {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  )
}
