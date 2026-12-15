'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  CalendarRange,
  ExternalLink,
  Gamepad2,
  Gauge,
  GitBranch,
  KeyRound,
  LogOut,
  Settings,
  Shield,
  Sparkles,
  Users,
  UserRound
} from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'
import { ThemeToggle } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

const nav = [
  { href: '/admin', label: 'Обзор', icon: Gauge, exact: true },
  { href: '/admin/teams', label: 'Команды', icon: Shield },
  { href: '/admin/players', label: 'Игроки', icon: UserRound },
  { href: '/admin/points', label: 'Баллы и зачёт', icon: Sparkles },
  { href: '/admin/tournament', label: 'Турнир', icon: GitBranch },
  { href: '/admin/games', label: 'Игры', icon: Gamepad2 },
  { href: '/admin/seasons', label: 'Сезоны', icon: CalendarRange },
  { href: '/admin/api', label: 'API серверы', icon: KeyRound },
  { href: '/admin/settings', label: 'Настройки', icon: Settings }
]

export function AdminNav({ eventName }: { eventName: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  const logout = async () => {
    setLoggingOut(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      router.replace('/admin/login')
      router.refresh()
    }
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[248px] flex-col border-r border-white/[0.07] bg-abyss/95 backdrop-blur-xl md:flex">
        <div className="flex h-[72px] items-center gap-3 border-b border-white/[0.06] px-5">
          <BrandMark className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-[12px] font-bold uppercase tracking-[0.18em] text-white">
              {eventName}
            </div>
            <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-cyan/80">
              control panel
            </div>
          </div>
          <ThemeToggle className="h-8 w-8" />
        </div>

        <div className="px-3 py-4">
          <div className="mb-2 px-2 font-mono text-[11px] uppercase tracking-[0.26em] text-slate-400">
            navigation
          </div>
          <nav className="space-y-1">
            {nav.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(item.href + '/')
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'group relative flex items-center gap-3 border px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] transition',
                    active
                      ? 'border-cyan/25 bg-cyan/[0.07] text-cyan'
                      : 'border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.02] hover:text-slate-200'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                  {active && (
                    <span className="absolute inset-y-2 left-0 w-px bg-cyan shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-2 border-t border-white/[0.06] p-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 border border-white/[0.06] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400 transition hover:border-cyan/25 hover:text-cyan"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            открыть лидерборд
          </Link>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="flex w-full items-center gap-2 border border-white/[0.06] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400 transition hover:border-rose-400/30 hover:text-rose-300 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? 'выход…' : 'выйти'}
          </button>
          <div className="flex items-center justify-between px-1 pt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
            <span>realtime</span>
            <span className="inline-flex items-center gap-1 text-cyan/75">
              <span className="h-1 w-1 rounded-full bg-cyan/70" />
              online
            </span>
          </div>
        </div>
      </aside>

      <div className="sticky top-0 z-40 border-b border-white/[0.07] bg-abyss/95 backdrop-blur-xl md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/admin" className="flex items-center gap-2">
            <BrandMark className="h-7 w-7" />
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-white">
              {eventName}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle className="h-8 w-8" />
            <Link
              href="/"
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 border border-white/10 px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400"
            >
              <Users className="h-3 w-3" />
              site
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-8 items-center gap-1.5 border border-white/10 px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400"
            >
              <LogOut className="h-3 w-3" />
            </button>
          </div>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-white/[0.05] px-2 py-1.5">
          {nav.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + '/')
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em]',
                  active ? 'bg-cyan/10 text-cyan' : 'text-slate-400'
                )}
              >
                <Icon className="h-3 w-3" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>
    </>
  )
}
