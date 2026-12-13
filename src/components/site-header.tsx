'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import useSWR from 'swr'
import {
  GitBranch,
  LayoutGrid,
  LogIn,
  Maximize2,
  Minimize2,
  Users
} from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'
import { LiveBadge, useRealtime } from '@/components/realtime-provider'
import { ThemeToggle } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

const links = [
  { href: '/', label: 'Лидерборд', icon: LayoutGrid },
  { href: '/tournament', label: 'Сетка', icon: GitBranch },
  { href: '/teams', label: 'Команды', icon: Users }
]

function LiveClock() {
  const [now, setNow] = useState<string>('--:--:--')
  useEffect(() => {
    const tick = () =>
      setNow(
        new Intl.DateTimeFormat('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          timeZone: 'Europe/Moscow'
        }).format(new Date())
      )
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <span className="hidden items-center gap-2 font-mono text-[12px] tracking-[0.16em] text-slate-400 sm:inline-flex">
      <span className="text-slate-400">MSK</span>
      <span className="text-slate-200 tabular-nums" suppressHydrationWarning>
        {now}
      </span>
    </span>
  )
}

function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(false)
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    onChange()
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      // Fullscreen can be blocked by browser policy in embedded frames.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex h-9 w-9 items-center justify-center border border-white/10 bg-white/[0.02] text-slate-400 transition hover:border-cyan/40 hover:text-cyan"
      title={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
      aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
    >
      {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
    </button>
  )
}

export function SiteHeader({
  eventName,
  eventDates
}: {
  eventName: string
  eventDates: string
}) {
  const pathname = usePathname()
  const { lastEventAt } = useRealtime()
  const { data } = useSWR<{ settings: { eventName: string; eventDates: string } }>(
    '/api/public/settings',
    (url: string) => fetch(url).then((response) => response.json()),
    {
      fallbackData: { settings: { eventName, eventDates } },
      refreshInterval: 30000,
      revalidateOnFocus: true
    }
  )
  const name = data?.settings.eventName || eventName
  const dates = data?.settings.eventDates || eventDates

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-void/72 backdrop-blur-xl">
      <div className="container-wide flex h-[68px] items-center justify-between gap-4">
        <Link href="/" className="group flex min-w-0 items-center gap-3">
          <BrandMark className="transition-transform duration-300 group-hover:scale-105" />
          <span className="min-w-0">
            <span className="block truncate font-display text-sm font-bold tracking-[0.2em] text-white sm:text-base">
              {name}
            </span>
            <span className="mt-0.5 block font-mono text-[11px] uppercase tracking-[0.24em] text-cyan/90">
              tournament live system
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const active =
              link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'group relative inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] transition',
                  active ? 'text-cyan' : 'text-slate-400 hover:text-slate-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {link.label}
                {active && (
                  <span className="absolute inset-x-3 -bottom-[19px] h-px bg-cyan shadow-[0_0_12px_rgba(34,211,238,0.8)]" />
                )}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-3 border-r border-white/10 pr-4 md:flex">
            <LiveBadge />
            <LiveClock />
            {lastEventAt && (
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400 xl:inline">
                sync {new Date(lastEventAt).toLocaleTimeString('ru-RU', { timeZone: 'Europe/Moscow' })}
              </span>
            )}
          </div>
          <span className="md:hidden">
            <LiveBadge showLabel={false} />
          </span>
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400 xl:inline">
            {dates}
          </span>
          <ThemeToggle />
          <FullscreenButton />
          <Link
            href="/admin"
            className="inline-flex h-9 items-center gap-2 border border-cyan/25 bg-cyan/[0.06] px-3 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan transition hover:border-cyan/60 hover:bg-cyan/10"
            title="Панель администратора"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </Link>
        </div>
      </div>

      <div className="container-wide flex items-center justify-between gap-2 border-t border-white/[0.04] py-1.5 lg:hidden">
        {links.map((link) => {
          const active =
            link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)
          const Icon = link.icon
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'inline-flex flex-1 items-center justify-center gap-2 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em]',
                active ? 'text-cyan' : 'text-slate-400'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {link.label}
            </Link>
          )
        })}
      </div>
    </header>
  )
}
