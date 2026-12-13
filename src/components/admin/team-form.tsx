'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Loader2, Save, Trash2, Users } from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import { ImageUpload } from '@/components/admin/image-upload'
import { TeamLogo } from '@/components/team-logo'
import { cn, hexToRgba, isSafeImageUrl } from '@/lib/utils'

export type TeamFormValue = {
  id?: string
  name: string
  tag: string
  city: string
  motto: string
  description: string
  logoUrl: string
  coverUrl: string
  accentColor: string
  captain: string
  seed: string
}

export const emptyTeam: TeamFormValue = {
  name: '',
  tag: '',
  city: '',
  motto: '',
  description: '',
  logoUrl: '',
  coverUrl: '',
  accentColor: '#22d3ee',
  captain: '',
  seed: ''
}

export function TeamForm({
  initial,
  mode
}: {
  initial: TeamFormValue
  mode: 'create' | 'edit'
}) {
  const router = useRouter()
  const [value, setValue] = useState<TeamFormValue>(initial)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof TeamFormValue>(key: K, next: TeamFormValue[K]) =>
    setValue((current) => ({ ...current, [key]: next }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const payload = {
        name: value.name,
        tag: value.tag,
        city: value.city || null,
        motto: value.motto || null,
        description: value.description || null,
        logoUrl: value.logoUrl || null,
        coverUrl: value.coverUrl || null,
        accentColor: value.accentColor,
        captain: value.captain || null,
        seed: value.seed ? Number(value.seed) : null
      }
      const response = await fetch(
        mode === 'create' ? '/api/admin/teams' : `/api/admin/teams/${value.id}`,
        {
          method: mode === 'create' ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      )
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось сохранить команду')
        return
      }
      router.push('/admin/teams')
      router.refresh()
    } catch {
      setError('Сервер недоступен. Попробуйте ещё раз.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!value.id) return
    if (!window.confirm(`Удалить команду ${value.name}? Баллы команды будут удалены из зачёта.`)) {
      return
    }
    setDeleting(true)
    setError(null)
    try {
      const response = await fetch(`/api/admin/teams/${value.id}`, { method: 'DELETE' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось удалить команду')
        return
      }
      router.push('/admin/teams')
      router.refresh()
    } catch {
      setError('Сервер недоступен')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <AdminCard title="Идентификация" description="Основные данные команды">
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="team-name">
                Название команды *
              </label>
              <input
                id="team-name"
                className="input"
                value={value.name}
                onChange={(event) => set('name', event.target.value)}
                placeholder="VOID RUNNERS"
                required
                maxLength={60}
              />
            </div>
            <div>
              <label className="label" htmlFor="team-tag">
                Тег *
              </label>
              <input
                id="team-tag"
                className="input font-mono uppercase"
                value={value.tag}
                onChange={(event) => set('tag', event.target.value.toUpperCase())}
                placeholder="VR"
                required
                maxLength={8}
              />
            </div>
            <div>
              <label className="label" htmlFor="team-seed">
                Посев
              </label>
              <input
                id="team-seed"
                className="input font-mono"
                type="number"
                min={1}
                max={999}
                value={value.seed}
                onChange={(event) => set('seed', event.target.value)}
                placeholder="автоматически"
              />
            </div>
            <div>
              <label className="label" htmlFor="team-city">
                Город
              </label>
              <input
                id="team-city"
                className="input"
                value={value.city}
                onChange={(event) => set('city', event.target.value)}
                placeholder="Москва"
                maxLength={80}
              />
            </div>
            <div>
              <label className="label" htmlFor="team-captain">
                Капитан
              </label>
              <input
                id="team-captain"
                className="input"
                value={value.captain}
                onChange={(event) => set('captain', event.target.value)}
                placeholder="Никнейм капитана"
                maxLength={80}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Акцентный цвет</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(value.accentColor) ? value.accentColor : '#22d3ee'}
                  onChange={(event) => set('accentColor', event.target.value)}
                  className="h-10 w-14 cursor-pointer border border-white/10 bg-transparent p-1"
                  aria-label="Выбор цвета"
                />
                <input
                  className="input w-36 font-mono uppercase"
                  value={value.accentColor}
                  onChange={(event) => set('accentColor', event.target.value)}
                  maxLength={7}
                  pattern="^#[0-9a-fA-F]{6}$"
                  title="HEX-цвет, например #22d3ee"
                />
                <div
                  className="h-10 flex-1 border"
                  style={{
                    borderColor: hexToRgba(value.accentColor, 0.35),
                    background: `linear-gradient(90deg, ${hexToRgba(value.accentColor, 0.05)}, ${hexToRgba(value.accentColor, 0.25)})`
                  }}
                />
              </div>
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Публичный профиль" description="То, что увидят зрители на экране">
          <div className="space-y-4 p-4 sm:p-5">
            <div>
              <label className="label" htmlFor="team-motto">
                Девиз
              </label>
              <input
                id="team-motto"
                className="input"
                value={value.motto}
                onChange={(event) => set('motto', event.target.value)}
                placeholder="Из пустоты — в легенды."
                maxLength={140}
              />
            </div>
            <div>
              <label className="label" htmlFor="team-description">
                Описание
              </label>
              <textarea
                id="team-description"
                className="textarea"
                value={value.description}
                onChange={(event) => set('description', event.target.value)}
                placeholder="История команды, стиль игры, достижения…"
                maxLength={1600}
                rows={5}
              />
              <div className="mt-1 text-right font-mono text-[11px] text-slate-400">
                {value.description.length}/1600
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ImageUpload
                label="Логотип"
                hint="PNG/WEBP с прозрачностью, квадрат"
                value={value.logoUrl}
                onChange={(url) => set('logoUrl', url)}
              />
              <ImageUpload
                label="Фото / обложка команды"
                hint="Широкое изображение 16:9 или 2:1"
                value={value.coverUrl}
                onChange={(url) => set('coverUrl', url)}
              />
            </div>
          </div>
        </AdminCard>

        {error && (
          <div className="border border-rose-500/30 bg-rose-500/[0.06] px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border border-white/[0.07] bg-[#070c17]/80 px-4 py-3">
          <Link href="/admin/teams" className="btn-ghost">
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад
          </Link>
          <div className="flex items-center gap-2">
            {mode === 'edit' && (
              <button
                type="button"
                onClick={remove}
                className="btn-danger"
                disabled={deleting || saving}
              >
                {deleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Удалить
              </button>
            )}
            <button type="submit" className="btn-solid" disabled={saving || deleting}>
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? 'Сохранение…' : mode === 'create' ? 'Создать команду' : 'Сохранить'}
            </button>
          </div>
        </div>
      </div>

      <div className="xl:sticky xl:top-8 xl:self-start">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
          <span>live preview</span>
          <span className="text-cyan/75">team card</span>
        </div>
        <div
          className="relative overflow-hidden border border-white/10 bg-[#070c17]"
          style={{ boxShadow: `0 0 50px ${hexToRgba(value.accentColor, 0.08)}` }}
        >
          <div className="relative h-36 overflow-hidden bg-[#050912]">
            {isSafeImageUrl(value.coverUrl) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value.coverUrl} alt="" className="h-full w-full object-cover opacity-80" />
            ) : (
              <div
                className="flex h-full items-center justify-center"
                style={{
                  background: `radial-gradient(ellipse at 70% 20%, ${hexToRgba(value.accentColor, 0.22)}, transparent 60%), #060a14`
                }}
              >
                <span
                  className="font-display text-6xl font-black opacity-20"
                  style={{ color: value.accentColor }}
                >
                  {value.tag || 'TAG'}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#070c17] via-transparent to-transparent" />
            <div
              className="absolute inset-x-0 top-0 h-px"
              style={{ backgroundColor: value.accentColor }}
            />
          </div>
          <div className="relative px-4 pb-4">
            <div className="-mt-8 flex items-end justify-between">
              <TeamLogo
                name={value.name || 'TEAM'}
                tag={value.tag || 'TM'}
                logoUrl={value.logoUrl || null}
                accentColor={value.accentColor}
                className="h-16 w-16 rounded-md bg-[#070c17]"
              />
              <span
                className="border px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em]"
                style={{
                  color: value.accentColor,
                  borderColor: hexToRgba(value.accentColor, 0.35),
                  backgroundColor: hexToRgba(value.accentColor, 0.06)
                }}
              >
                {value.tag || 'TAG'}
              </span>
            </div>
            <h3 className="mt-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-white">
              {value.name || 'Название команды'}
            </h3>
            <p className="mt-1 text-sm italic text-slate-400">
              «{value.motto || 'Девиз команды'}»
            </p>
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
              {value.description || 'Описание команды появится здесь.'}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3 w-3" />
                {value.captain || 'капитан не указан'}
              </span>
              <span>{value.city || 'город'}</span>
            </div>
          </div>
        </div>
        <p className={cn('mt-3 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400')}>
          обновляется вместе с полями формы
        </p>
      </div>
    </form>
  )
}
