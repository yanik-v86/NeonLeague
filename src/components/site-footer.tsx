import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import type { AppSettings } from '@/lib/settings'

export function SiteFooter({ settings }: { settings: AppSettings }) {
  return (
    <footer className="relative z-10 mt-16 border-t border-white/[0.06] bg-void/60">
      <div className="container-wide flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <BrandMark className="h-8 w-8" />
          <div>
            <div className="font-display text-xs font-bold tracking-[0.2em] text-slate-300">
              {settings.eventName}
            </div>
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
              {settings.footerNote}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
          <span>{settings.venue}</span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" />
          <span>{settings.eventDates}</span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" />
          <span className="inline-flex items-center gap-2 text-cyan/80">
            <span className="h-1 w-1 rounded-full bg-cyan/70" />
            realtime sync enabled
          </span>
          <Link href="/admin" className="transition hover:text-cyan">
            /admin
          </Link>
        </div>
      </div>
    </footer>
  )
}
