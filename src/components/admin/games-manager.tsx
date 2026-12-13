'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  Check,
  Gamepad2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X
} from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import { ImageUpload } from '@/components/admin/image-upload'
import type { GameSummary } from '@/lib/types'
import { cn, hexToRgba, isSafeImageUrl } from '@/lib/utils'

export type AdminGame = GameSummary & {
  _count?: { tournaments: number; pointEvents: number }
}

type FormState = {
  name: string
  shortName: string
  slug: string
  description: string
  logoUrl: string
  coverUrl: string
  accentColor: string
  sortOrder: string
  isActive: boolean
}

const emptyForm: FormState = {
  name: '',
  shortName: '',
  slug: '',
  description: '',
  logoUrl: '',
  coverUrl: '',
  accentColor: '#22d3ee',
  sortOrder: '0',
  isActive: true
}

function toForm(game: AdminGame): FormState {
  return {
    name: game.name,
    shortName: game.shortName ?? '',
    slug: game.slug,
    description: game.description ?? '',
    logoUrl: game.logoUrl ?? '',
    coverUrl: game.coverUrl ?? '',
    accentColor: game.accentColor,
    sortOrder: String(game.sortOrder),
    isActive: game.isActive
  }
}

export function GamesManager({ initialGames }: { initialGames: AdminGame[] }) {
  const router = useRouter()
  const [games, setGames] = useState(initialGames)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  const update = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }))

  const load = async () => {
    const response = await fetch('/api/admin/games')
    const payload = await response.json().catch(() => ({}))
    if (response.ok && Array.isArray(payload.games)) setGames(payload.games)
  }

  const reset = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const startEdit = (game: AdminGame) => {
    setForm(toForm(game))
    setEditingId(game.id)
    setMessage(null)
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      const response = await fetch(
        editingId ? `/api/admin/games/${editingId}` : '/api/admin/games',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            shortName: form.shortName,
            slug: form.slug,
            description: form.description,
            logoUrl: form.logoUrl || null,
            coverUrl: form.coverUrl || null,
            accentColor: form.accentColor,
            sortOrder: Number(form.sortOrder) || 0,
            isActive: form.isActive
          })
        }
      )
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось сохранить игру' })
        return
      }
      setMessage({ type: 'ok', text: editingId ? 'Игра обновлена' : 'Игра добавлена' })
      reset()
      await load()
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setSaving(false)
    }
  }

  const remove = async (game: AdminGame) => {
    if (!window.confirm(`Удалить игру «${game.name}»?`)) return
    setDeletingId(game.id)
    setMessage(null)
    try {
      const response = await fetch(`/api/admin/games/${game.id}`, { method: 'DELETE' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось удалить игру' })
        return
      }
      setMessage({ type: 'ok', text: 'Игра удалена' })
      if (editingId === game.id) reset()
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
        title={editingId ? 'Редактировать игру' : 'Новая игра'}
        description="Название, описание и обложка видны на экране турнира"
        className="xl:col-span-5"
      >
        <form onSubmit={save} className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="label">Название</label>
              <input
                className="input"
                value={form.name}
                onChange={(event) => update({ name: event.target.value })}
                placeholder="Counter-Strike 2"
                required
              />
            </div>
            <div>
              <label className="label">Тег</label>
              <input
                className="input font-mono"
                value={form.shortName}
                onChange={(event) => update({ shortName: event.target.value })}
                placeholder="CS2"
                maxLength={16}
              />
            </div>
            <div>
              <label className="label">Слаг</label>
              <input
                className="input font-mono"
                value={form.slug}
                onChange={(event) =>
                  update({ slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })
                }
                placeholder="cs2"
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
              placeholder="Тактический шутер 5×5…"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Акцент</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(event) => update({ accentColor: event.target.value })}
                  className="h-9 w-12 cursor-pointer border border-white/10 bg-transparent"
                  aria-label="Акцентный цвет"
                />
                <input
                  className="input font-mono"
                  value={form.accentColor}
                  onChange={(event) => update({ accentColor: event.target.value })}
                  pattern="^#[0-9a-fA-F]{6}$"
                />
              </div>
            </div>
            <div>
              <label className="label">Порядок</label>
              <input
                className="input font-mono"
                type="number"
                min={0}
                max={999}
                value={form.sortOrder}
                onChange={(event) => update({ sortOrder: event.target.value })}
              />
            </div>
          </div>

          <ImageUpload
            label="Логотип"
            value={form.logoUrl}
            onChange={(url) => update({ logoUrl: url })}
            compact
            previewClassName="object-contain p-2"
          />
          <ImageUpload
            label="Обложка"
            value={form.coverUrl}
            onChange={(url) => update({ coverUrl: url })}
            compact
          />

          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => update({ isActive: event.target.checked })}
              className="h-4 w-4 accent-cyan"
            />
            Игра активна и доступна на сайте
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
              {editingId ? 'Сохранить' : 'Добавить игру'}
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
        title="Дисциплины лиги"
        description={`${games.length} игр · участвуют в турнирах и зачёте`}
        className="xl:col-span-7"
      >
        {games.length ? (
          <div>
            {games.map((game) => (
              <div
                key={game.id}
                className="flex flex-wrap items-center gap-3 border-b border-white/[0.04] px-4 py-3 last:border-0 sm:px-5"
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center border bg-abyss"
                  style={{ borderColor: hexToRgba(game.accentColor, 0.35) }}
                >
                  {isSafeImageUrl(game.logoUrl) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={game.logoUrl as string}
                      alt={game.name}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Gamepad2 className="h-4 w-4" style={{ color: game.accentColor }} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-display text-[12px] font-bold uppercase tracking-[0.08em] text-slate-200">
                      {game.name}
                    </span>
                    {game.shortName && (
                      <span
                        className="border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase"
                        style={{
                          color: game.accentColor,
                          borderColor: hexToRgba(game.accentColor, 0.3)
                        }}
                      >
                        {game.shortName}
                      </span>
                    )}
                    {!game.isActive && (
                      <span className="border border-white/10 px-1.5 py-0.5 font-mono text-[11px] uppercase text-slate-400">
                        скрыта
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                    {game.slug} · турниров {game._count?.tournaments ?? 0} · начислений{' '}
                    {game._count?.pointEvents ?? 0}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(game)}
                    className="inline-flex h-7 items-center gap-1 border border-white/10 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-cyan/30 hover:text-cyan"
                  >
                    <Pencil className="h-3 w-3" />
                    правка
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(game)}
                    disabled={deletingId === game.id}
                    className="inline-flex h-7 items-center gap-1 border border-white/10 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40"
                  >
                    {deletingId === game.id ? (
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
            Игр пока нет. Добавьте первую дисциплину.
          </div>
        )}
      </AdminCard>
    </div>
  )
}
