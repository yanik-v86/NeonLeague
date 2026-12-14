'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  CalendarRange,
  Check,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  X
} from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import type { SeasonSummary } from '@/lib/types'
import { cn, fmtDate } from '@/lib/utils'

export type AdminSeason = SeasonSummary & {
  _count?: { tournaments: number; pointEvents: number }
}

export type AdminGameOption = {
  id: string
  name: string
  shortName: string | null
  accentColor: string
  isActive: boolean
}

type FormState = {
  number: string
  name: string
  description: string
  status: 'DRAFT' | 'LIVE' | 'FINISHED'
  startsAt: string
  endsAt: string
  isCurrent: boolean
  gameIds: string[]
}

const emptyForm: FormState = {
  number: '',
  name: '',
  description: '',
  status: 'LIVE',
  startsAt: '',
  endsAt: '',
  isCurrent: true,
  gameIds: []
}

function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function toForm(season: AdminSeason): FormState {
  return {
    number: String(season.number),
    name: season.name,
    description: season.description ?? '',
    status: season.status,
    startsAt: toLocalInput(season.startsAt),
    endsAt: toLocalInput(season.endsAt),
    isCurrent: season.isCurrent,
    gameIds: season.gameIds ?? []
  }
}

const statusLabels: Record<FormState['status'], string> = {
  DRAFT: 'Черновик',
  LIVE: 'Идёт',
  FINISHED: 'Завершён'
}

export function SeasonsManager({
  initialSeasons,
  games
}: {
  initialSeasons: AdminSeason[]
  games: AdminGameOption[]
}) {
  const router = useRouter()
  const allGameIds = games.map((game) => game.id)
  const [seasons, setSeasons] = useState(initialSeasons)
  const [form, setForm] = useState<FormState>({
    ...emptyForm,
    number: String(Math.max(0, ...initialSeasons.map((season) => season.number)) + 1),
    gameIds: allGameIds
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  const update = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }))

  const load = async () => {
    const response = await fetch('/api/admin/seasons')
    const payload = await response.json().catch(() => ({}))
    if (response.ok && Array.isArray(payload.seasons)) setSeasons(payload.seasons)
  }

  const reset = () => {
    const next = Math.max(0, ...seasons.map((season) => season.number)) + 1
    setForm({ ...emptyForm, number: String(next), gameIds: allGameIds })
    setEditingId(null)
  }

  const startEdit = (season: AdminSeason) => {
    setForm(toForm(season))
    setEditingId(season.id)
    setMessage(null)
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      const response = await fetch(
        editingId ? `/api/admin/seasons/${editingId}` : '/api/admin/seasons',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            number: Number(form.number),
            name: form.name,
            description: form.description,
            status: form.status,
            startsAt: form.startsAt || null,
            endsAt: form.endsAt || null,
            isCurrent: form.isCurrent,
            gameIds: form.gameIds
          })
        }
      )
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось сохранить сезон' })
        return
      }
      setMessage({ type: 'ok', text: editingId ? 'Сезон обновлён' : 'Сезон добавлен' })
      reset()
      await load()
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setSaving(false)
    }
  }

  const makeCurrent = async (season: AdminSeason) => {
    setSaving(true)
    setMessage(null)
    try {
      const response = await fetch(`/api/admin/seasons/${season.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          number: season.number,
          name: season.name,
          description: season.description,
          status: season.status,
          startsAt: season.startsAt,
          endsAt: season.endsAt,
          isCurrent: true
        })
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось выбрать сезон' })
        return
      }
      setMessage({ type: 'ok', text: `Текущий сезон — ${season.name}` })
      await load()
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setSaving(false)
    }
  }

  const remove = async (season: AdminSeason) => {
    if (!window.confirm(`Удалить сезон «${season.name}»?`)) return
    setDeletingId(season.id)
    setMessage(null)
    try {
      const response = await fetch(`/api/admin/seasons/${season.id}`, { method: 'DELETE' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось удалить сезон' })
        return
      }
      setMessage({ type: 'ok', text: 'Сезон удалён' })
      if (editingId === season.id) reset()
      await load()
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <AdminCard
        title={editingId ? 'Редактировать сезон' : 'Новый сезон'}
        description="Текущий сезон открывается на сайте по умолчанию"
        className="xl:col-span-5"
      >
        <form onSubmit={save} className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Номер</label>
              <input
                className="input font-mono"
                type="number"
                min={1}
                max={999}
                value={form.number}
                onChange={(event) => update({ number: event.target.value })}
                required
              />
            </div>
            <div className="col-span-2">
              <label className="label">Название</label>
              <input
                className="input"
                value={form.name}
                onChange={(event) => update({ name: event.target.value })}
                placeholder="Сезон 2"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Описание</label>
            <textarea
              className="textarea"
              rows={3}
              value={form.description}
              onChange={(event) => update({ description: event.target.value })}
              placeholder="Второй сезон лиги…"
            />
          </div>

          <div>
            <label className="label">Статус</label>
            <select
              className="select"
              value={form.status}
              onChange={(event) =>
                update({ status: event.target.value as FormState['status'] })
              }
            >
              <option value="DRAFT">Черновик</option>
              <option value="LIVE">Идёт</option>
              <option value="FINISHED">Завершён</option>
            </select>
          </div>

          <div>
            <label className="label">Игры сезона</label>
            {games.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {games.map((game) => {
                  const checked = form.gameIds.includes(game.id)
                  return (
                    <label
                      key={game.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-xs transition',
                        checked
                          ? 'border-cyan/30 bg-cyan/[0.06] text-slate-200'
                          : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-300'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          update({
                            gameIds: checked
                              ? form.gameIds.filter((id) => id !== game.id)
                              : [...form.gameIds, game.id]
                          })
                        }
                        className="h-4 w-4 accent-cyan"
                      />
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: game.accentColor }}
                      />
                      <span className="min-w-0 flex-1 truncate">{game.name}</span>
                      {!game.isActive && (
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
                          скрыта
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>
            ) : (
              <p className="border border-white/10 bg-white/[0.02] px-3 py-2 text-xs text-slate-400">
                В каталоге пока нет игр. Добавьте их в разделе «Игры».
              </p>
            )}
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              Определяют фильтры игр на публичных экранах. Если не выбрано ни одной
              игры, доступны все игры каталога.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Начало</label>
              <input
                className="input font-mono text-xs"
                type="datetime-local"
                value={form.startsAt}
                onChange={(event) => update({ startsAt: event.target.value })}
              />
            </div>
            <div>
              <label className="label">Конец</label>
              <input
                className="input font-mono text-xs"
                type="datetime-local"
                value={form.endsAt}
                onChange={(event) => update({ endsAt: event.target.value })}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.isCurrent}
              onChange={(event) => update({ isCurrent: event.target.checked })}
              className="h-4 w-4 accent-cyan"
            />
            Сделать текущим сезоном
          </label>

          {message && (
            <div
              className={cn(
                'border px-3 py-2 text-xs',
                message.type === 'ok'
                  ? 'border-cyan/25 bg-cyan/[0.06] text-cyan'
                  : 'border-rose-500/30 bg-rose-500/[0.06] text-rose-300'
              )}
            >
              {message.text}
            </div>
          )}

          <div className="flex gap-2">
            <button type="submit" className="btn-solid flex-1" disabled={saving}>
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : editingId ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {editingId ? 'Сохранить' : 'Добавить сезон'}
            </button>
            {editingId && (
              <button type="button" onClick={reset} className="btn-ghost" disabled={saving}>
                <X className="h-3.5 w-3.5" />
                Отмена
              </button>
            )}
          </div>
        </form>
      </AdminCard>

      <AdminCard
        title="Сезоны лиги"
        description={`${seasons.length} сезонов · архив доступен зрителям`}
        className="xl:col-span-7"
      >
        {seasons.length ? (
          <div>
            {seasons.map((season) => (
              <div
                key={season.id}
                className="flex flex-wrap items-center gap-3 border-b border-white/[0.04] px-4 py-3 last:border-0 sm:px-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/10 bg-white/[0.02] font-display text-sm font-black text-cyan">
                  {season.number}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-display text-[12px] font-bold uppercase tracking-[0.08em] text-slate-200">
                      {season.name}
                    </span>
                    {season.isCurrent && (
                      <span className="inline-flex items-center gap-1 border border-amber-300/30 bg-amber-300/[0.07] px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-amber-200">
                        <Star className="h-2.5 w-2.5" />
                        текущий
                      </span>
                    )}
                    <span
                      className={cn(
                        'border px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em]',
                        season.status === 'LIVE'
                          ? 'border-cyan/30 bg-cyan/[0.06] text-cyan'
                          : season.status === 'FINISHED'
                            ? 'border-lime/25 bg-lime/[0.06] text-lime'
                            : 'border-white/10 text-slate-400'
                      )}
                    >
                      {statusLabels[season.status]}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                    турниров {season._count?.tournaments ?? 0} ·{' '}
                    {season.gameIds?.length ? `игр ${season.gameIds.length}` : 'все игры'} ·
                    начислений {season._count?.pointEvents ?? 0}
                    {season.startsAt ? ` · старт ${fmtDate(season.startsAt)}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {!season.isCurrent && (
                    <button
                      type="button"
                      onClick={() => makeCurrent(season)}
                      disabled={saving}
                      className="inline-flex h-7 items-center gap-1 border border-white/10 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-amber-300/40 hover:text-amber-200 disabled:opacity-40"
                      title="Сделать текущим"
                    >
                      <CalendarRange className="h-3 w-3" />
                      текущий
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(season)}
                    className="inline-flex h-7 items-center gap-1 border border-white/10 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-cyan/30 hover:text-cyan"
                  >
                    <Pencil className="h-3 w-3" />
                    правка
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(season)}
                    disabled={deletingId === season.id}
                    className="inline-flex h-7 items-center gap-1 border border-white/10 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40"
                  >
                    {deletingId === season.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Trash2 className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-12 text-center text-sm text-slate-400">
            Сезонов пока нет. Создайте первый сезон.
          </div>
        )}
      </AdminCard>
    </div>
  )
}
