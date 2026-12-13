'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { CalendarDays, Loader2, MapPin, Save, Trophy } from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import type { AppSettings } from '@/lib/settings'

export function SettingsForm({ initial }: { initial: AppSettings }) {
  const router = useRouter()
  const [value, setValue] = useState<AppSettings>(initial)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  )

  const set = <K extends keyof AppSettings>(key: K, next: AppSettings[K]) =>
    setValue((current) => ({ ...current, [key]: next }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value)
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: data.error || 'Не удалось сохранить настройки' })
        return
      }
      setMessage({ type: 'ok', text: 'Настройки сохранены и отправлены на экраны' })
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-5">
        <AdminCard title="Событие" description="Заголовки и метаданные лидерборда">
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="setting-event-name">
                Название события *
              </label>
              <input
                id="setting-event-name"
                className="input font-display uppercase"
                value={value.eventName}
                onChange={(event) => set('eventName', event.target.value)}
                maxLength={100}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="setting-tagline">
                Подзаголовок / слоган
              </label>
              <input
                id="setting-tagline"
                className="input"
                value={value.eventTagline}
                onChange={(event) => set('eventTagline', event.target.value)}
                maxLength={200}
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-dates">
                Даты
              </label>
              <input
                id="setting-dates"
                className="input"
                value={value.eventDates}
                onChange={(event) => set('eventDates', event.target.value)}
                maxLength={100}
                placeholder="12 — 14 ДЕКАБРЯ 2026"
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-venue">
                Площадка
              </label>
              <input
                id="setting-venue"
                className="input"
                value={value.venue}
                onChange={(event) => set('venue', event.target.value)}
                maxLength={120}
                placeholder="CYBER ARENA · MOSCOW"
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-prize">
                Призовой фонд
              </label>
              <input
                id="setting-prize"
                className="input"
                value={value.prizePool}
                onChange={(event) => set('prizePool', event.target.value)}
                maxLength={100}
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-organizer">
                Организатор
              </label>
              <input
                id="setting-organizer"
                className="input"
                value={value.organizer}
                onChange={(event) => set('organizer', event.target.value)}
                maxLength={100}
              />
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Тексты" description="Лента и подпись в футере">
          <div className="space-y-4 p-4 sm:p-5">
            <div>
              <label className="label" htmlFor="setting-ticker">
                Текст в live-ленте
              </label>
              <textarea
                id="setting-ticker"
                className="textarea min-h-[80px]"
                value={value.tickerText}
                onChange={(event) => set('tickerText', event.target.value)}
                maxLength={500}
                rows={3}
              />
            </div>
            <div>
              <label className="label" htmlFor="setting-footer">
                Подпись в футере
              </label>
              <input
                id="setting-footer"
                className="input"
                value={value.footerNote}
                onChange={(event) => set('footerNote', event.target.value)}
                maxLength={200}
              />
            </div>
          </div>
        </AdminCard>

        {message && (
          <div
            className={
              'border px-4 py-3 text-sm ' +
              (message.type === 'ok'
                ? 'border-cyan/25 bg-cyan/[0.06] text-cyan'
                : 'border-rose-500/30 bg-rose-500/[0.06] text-rose-300')
            }
          >
            {message.text}
          </div>
        )}

        <div className="flex justify-end border border-white/[0.07] bg-[#070c17]/80 px-4 py-3">
          <button type="submit" className="btn-solid" disabled={saving}>
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {saving ? 'Сохранение…' : 'Сохранить настройки'}
          </button>
        </div>
      </div>

      <div className="xl:sticky xl:top-8 xl:self-start">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
          <span>live preview</span>
          <span className="text-cyan/75">display header</span>
        </div>
        <div className="relative overflow-hidden border border-white/10 bg-[#060a14] p-5">
          <div className="absolute inset-0 bg-grid opacity-40 [background-size:32px_32px] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_0%,black,transparent)]" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/60 to-transparent" />
          <div className="relative">
            <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-cyan/80">
              live standings // season 04
            </div>
            <h3 className="mt-2 font-display text-2xl font-black uppercase leading-[0.95] tracking-[-0.02em]">
              <span className="bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
                {value.eventName || 'EVENT NAME'}
              </span>
            </h3>
            <p className="mt-2 text-xs uppercase tracking-[0.12em] text-slate-400">
              {value.eventTagline || 'Слоган события'}
            </p>
            <div className="mt-4 flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                <CalendarDays className="h-3 w-3 text-cyan/80" />
                {value.eventDates || 'даты'}
              </span>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                <MapPin className="h-3 w-3 text-cyan/80" />
                {value.venue || 'площадка'}
              </span>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-cyan/90">
                <Trophy className="h-3 w-3" />
                {value.prizePool || 'призовой фонд'}
              </span>
            </div>
            <div className="mt-4 border-t border-white/[0.06] pt-3 font-mono text-[11px] uppercase leading-relaxed tracking-[0.12em] text-slate-400">
              {value.tickerText || 'Текст live-ленты'}
            </div>
          </div>
        </div>
        <p className="mt-3 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
          изменения отправляются на публичные экраны
        </p>
      </div>
    </form>
  )
}
