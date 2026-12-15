'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  Power,
  PowerOff,
  Trash2
} from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import { cn, fmtDate } from '@/lib/utils'

type GameOption = {
  id: string
  name: string
  shortName: string | null
  slug: string
  accentColor: string
}

type ApiClientRow = {
  id: string
  name: string
  gameId: string
  isActive: boolean
  lastUsedAt: string | Date | null
  createdAt: string | Date
  game: GameOption
}

function toIso(value: string | Date | null) {
  if (!value) return null
  return typeof value === 'string' ? value : value.toISOString()
}

export function ApiClientsManager({
  initialClients,
  games
}: {
  initialClients: ApiClientRow[]
  games: GameOption[]
}) {
  const router = useRouter()
  const [clients, setClients] = useState(initialClients)
  const [name, setName] = useState('')
  const [gameId, setGameId] = useState(games[0]?.id || '')
  const [creating, setCreating] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [issued, setIssued] = useState<{ name: string; token: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const create = async (event: React.FormEvent) => {
    event.preventDefault()
    setCreating(true)
    setError(null)
    setIssued(null)
    setCopied(false)
    try {
      const response = await fetch('/api/admin/api-clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, gameId })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось создать API-ключ')
        return
      }
      setClients((current) => [data.client, ...current])
      setIssued({ name: data.client.name, token: data.token })
      setName('')
      router.refresh()
    } catch {
      setError('Сервер недоступен. Попробуйте ещё раз.')
    } finally {
      setCreating(false)
    }
  }

  const toggle = async (client: ApiClientRow) => {
    setBusyId(client.id)
    setError(null)
    try {
      const response = await fetch(`/api/admin/api-clients/${client.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !client.isActive })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось изменить ключ')
        return
      }
      setClients((current) =>
        current.map((item) => (item.id === client.id ? data.client : item))
      )
      router.refresh()
    } catch {
      setError('Сервер недоступен')
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (client: ApiClientRow) => {
    if (
      !window.confirm(
        `Удалить ключ «${client.name}»? Сервер потеряет доступ к API, закреплённые за ним матчи можно будет освободить в админке.`
      )
    ) {
      return
    }
    setBusyId(client.id)
    setError(null)
    try {
      const response = await fetch(`/api/admin/api-clients/${client.id}`, {
        method: 'DELETE'
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось удалить ключ')
        return
      }
      setClients((current) => current.filter((item) => item.id !== client.id))
      router.refresh()
    } catch {
      setError('Сервер недоступен')
    } finally {
      setBusyId(null)
    }
  }

  const copyToken = async () => {
    if (!issued) return
    try {
      await navigator.clipboard.writeText(issued.token)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Не удалось скопировать — выделите токен вручную')
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
      <div className="space-y-5">
        <AdminCard title="Новый ключ сервера" description="Один токен на один игровой сервер">
          <form onSubmit={create} className="space-y-4 p-4 sm:p-5">
            <div>
              <label className="label" htmlFor="api-client-game">
                Игра
              </label>
              <select
                id="api-client-game"
                className="select"
                value={gameId}
                onChange={(event) => setGameId(event.target.value)}
                required
              >
                {games.length === 0 && <option value="">Нет игр в каталоге</option>}
                {games.map((game) => (
                  <option key={game.id} value={game.id}>
                    {game.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                ключ работает только с матчами этой игры
              </p>
            </div>
            <div>
              <label className="label" htmlFor="api-client-name">
                Название сервера
              </label>
              <input
                id="api-client-name"
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="CS Source #1"
                maxLength={80}
                required
              />
            </div>
            {error && (
              <div className="border border-rose-500/30 bg-rose-500/[0.06] px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}
            <button
              type="submit"
              className="btn-primary w-full"
              disabled={creating || !gameId || games.length === 0}
            >
              {creating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Создать ключ
            </button>
          </form>
        </AdminCard>

        {issued && (
          <AdminCard title="Токен создан" description="Он показывается только один раз">
            <div className="space-y-3 p-4 sm:p-5">
              <div className="border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2 text-xs text-amber-200">
                Сохраните токен для сервера «{issued.name}». Повторно посмотреть его
                будет нельзя — при утере создайте новый ключ.
              </div>
              <div className="flex items-start gap-2 border border-cyan/25 bg-cyan/[0.04] p-3">
                <code className="min-w-0 flex-1 break-all font-mono text-xs text-cyan">
                  {issued.token}
                </code>
                <button
                  type="button"
                  onClick={copyToken}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 border border-white/10 px-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-slate-300 transition hover:border-cyan/40 hover:text-cyan"
                  title="Скопировать токен"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-lime" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'готово' : 'копировать'}
                </button>
              </div>
              <p className="font-mono text-[11px] uppercase leading-relaxed tracking-[0.12em] text-slate-400">
                заголовок запроса: Authorization: Bearer &lt;токен&gt;
                <br />
                документация: docs/API.md в репозитории
              </p>
            </div>
          </AdminCard>
        )}

        <AdminCard title="Как это работает">
          <div className="space-y-3 p-4 text-sm text-slate-400 sm:p-5">
            <p>
              Сервер забирает готовые матчи через{' '}
              <span className="font-mono text-cyan/80">GET /api/integration/v1/matches</span>,
              закрепляет матч за собой через{' '}
              <span className="font-mono text-cyan/80">claim</span> и присылает результат
              каждой карты вместе со статистикой игроков.
            </p>
            <p>
              Сайт сам считает баллы, двигает сетку и завершает серию, когда команда
              набирает нужное число побед по картам.
            </p>
            <p>
              Чтобы турнир был доступен серверу, включите «Разрешить управление через
              API» в параметрах турнира. Остальные турниры остаются полностью ручными.
            </p>
          </div>
        </AdminCard>
      </div>

      <AdminCard
        title="Ключи серверов"
        description="Отзыв ключа мгновенно запрещает запросы"
      >
        <div className="p-4 sm:p-5">
          {clients.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <KeyRound className="h-8 w-8 text-cyan/60" />
              <p className="font-display text-xs uppercase tracking-[0.14em] text-slate-300">
                Ключей пока нет
              </p>
              <p className="max-w-sm text-sm text-slate-400">
                Создайте первый ключ для игрового сервера. Без ключей сайт работает в
                ручном режиме.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {clients.map((client) => {
                const busy = busyId === client.id
                return (
                  <div
                    key={client.id}
                    className={cn(
                      'flex flex-col gap-3 border px-3 py-3 sm:flex-row sm:items-center sm:justify-between',
                      client.isActive
                        ? 'border-white/[0.07] bg-white/[0.015]'
                        : 'border-rose-500/20 bg-rose-500/[0.03]'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-xs font-bold uppercase tracking-[0.08em] text-white">
                          {client.name}
                        </span>
                        <span
                          className="border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em]"
                          style={{
                            color: client.game.accentColor,
                            borderColor: `${client.game.accentColor}55`,
                            backgroundColor: `${client.game.accentColor}12`
                          }}
                        >
                          {client.game.shortName || client.game.name}
                        </span>
                        <span
                          className={cn(
                            'font-mono text-[11px] uppercase tracking-[0.12em]',
                            client.isActive ? 'text-lime/80' : 'text-rose-300'
                          )}
                        >
                          {client.isActive ? 'активен' : 'отозван'}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
                        последний запрос:{' '}
                        {client.lastUsedAt ? fmtDate(toIso(client.lastUsedAt) as string, true) : 'ещё не использовался'}
                        {' · '}
                        создан {fmtDate(toIso(client.createdAt) as string, true)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggle(client)}
                        disabled={busy}
                        className="inline-flex h-8 items-center gap-1.5 border border-white/10 px-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-slate-300 transition hover:border-cyan/40 hover:text-cyan disabled:opacity-50"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : client.isActive ? (
                          <PowerOff className="h-3.5 w-3.5" />
                        ) : (
                          <Power className="h-3.5 w-3.5" />
                        )}
                        {client.isActive ? 'отозвать' : 'включить'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(client)}
                        disabled={busy}
                        className="inline-flex h-8 w-8 items-center justify-center border border-white/10 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-50"
                        title="Удалить ключ"
                        aria-label={`Удалить ключ ${client.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </AdminCard>
    </div>
  )
}
