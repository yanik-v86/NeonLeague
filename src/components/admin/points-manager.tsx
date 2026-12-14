'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  CircleSlash,
  Loader2,
  Sparkles,
  Trash2,
  Zap
} from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import { TeamLogo } from '@/components/team-logo'
import { PlayerAvatar } from '@/components/player-avatar'
import type { LeaderboardData, PointEventView } from '@/lib/types'
import { cn, fmtDate, fmtNumber, fmtSigned, hexToRgba } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((response) => response.json())

export type AdminPointEvent = PointEventView & { matchId?: string | null }

const categories: Record<string, { label: string; color: string }> = {
  AWARD: { label: 'Решение судей', color: '#22d3ee' },
  BONUS: { label: 'Бонус', color: '#a3e635' },
  PENALTY: { label: 'Штраф', color: '#fb7185' },
  MATCH: { label: 'Матч', color: '#e879f9' }
}

export function PointsManager({
  initialLeaderboard,
  initialEvents
}: {
  initialLeaderboard: LeaderboardData
  initialEvents: AdminPointEvent[]
}) {
  const router = useRouter()
  const [seasonId, setSeasonId] = useState(initialLeaderboard.scope.season?.id ?? '')
  const [gameId, setGameId] = useState('')
  const boardKey = `/api/public/leaderboard?season=${seasonId}&game=${gameId}`
  const { data = initialLeaderboard, mutate: mutateBoard } = useSWR<LeaderboardData>(
    boardKey,
    fetcher,
    {
      fallbackData: initialLeaderboard,
      refreshInterval: 20000,
      revalidateOnFocus: true,
      keepPreviousData: true
    }
  )
  const { data: eventsData, mutate: mutateEvents } = useSWR<{ events: AdminPointEvent[] }>(
    `/api/admin/points?season=${seasonId}&game=${gameId}`,
    fetcher,
    {
      fallbackData: { events: initialEvents },
      refreshInterval: 20000,
      revalidateOnFocus: true,
      keepPreviousData: true
    }
  )

  const [targetType, setTargetType] = useState<'team' | 'player'>('team')
  const [targetId, setTargetId] = useState(data.teams[0]?.id || data.players[0]?.id || '')
  const [amount, setAmount] = useState('10')
  const [category, setCategory] = useState('AWARD')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const [standingsTab, setStandingsTab] = useState<'teams' | 'players'>('teams')

  const options = targetType === 'team' ? data.teams : data.players

  useEffect(() => {
    const list = targetType === 'team' ? data.teams : data.players
    if (!list.some((item) => item.id === targetId)) {
      setTargetId(list[0]?.id || '')
    }
  }, [targetType, targetId, data.teams, data.players])

  const selected = useMemo(() => {
    if (targetType === 'team') {
      return data.teams.find((team) => team.id === targetId) || null
    }
    return data.players.find((player) => player.id === targetId) || null
  }, [data, targetType, targetId])

  const currentTotal = selected?.total ?? 0
  const delta = Number(amount) || 0
  const projected = currentTotal + Math.trunc(delta)

  const award = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!targetId) {
      setMessage({ type: 'error', text: 'Выберите команду или игрока' })
      return
    }
    if (!Number.isFinite(delta) || Math.trunc(delta) === 0) {
      setMessage({ type: 'error', text: 'Укажите ненулевое количество баллов' })
      return
    }
    setSaving(true)
    setMessage(null)
    try {
      const response = await fetch('/api/admin/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType,
          targetId,
          amount: Math.trunc(delta),
          category,
          reason: reason.trim() || null,
          seasonId: seasonId || null,
          gameId: gameId || null
        })
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось начислить баллы' })
        return
      }
      setMessage({
        type: 'ok',
        text: `Начислено ${fmtSigned(Math.trunc(delta))} баллов. Экран обновлён.`
      })
      setReason('')
      await Promise.all([mutateBoard(), mutateEvents()])
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setSaving(false)
    }
  }

  const removeEvent = async (event: AdminPointEvent) => {
    if (event.matchId) return
    if (!window.confirm('Отменить это начисление? Баллы будут списаны из зачёта.')) return
    setDeletingId(event.id)
    setMessage(null)
    try {
      const response = await fetch(`/api/admin/points/${event.id}`, { method: 'DELETE' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось отменить начисление' })
        return
      }
      setMessage({ type: 'ok', text: 'Начисление отменено' })
      await Promise.all([mutateBoard(), mutateEvents()])
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setDeletingId(null)
    }
  }

  const events = eventsData?.events ?? []
  const standings = standingsTab === 'teams' ? data.teams : data.players
  const maxScore = standings[0]?.total ?? 1

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-12">
        <AdminCard
          title="Начислить баллы"
          description="Ручное решение судей, бонус или штраф"
          className="xl:col-span-5"
        >
          <form onSubmit={award} className="space-y-4 p-4 sm:p-5">
            <div>
              <label className="label">Тип зачёта</label>
              <div className="grid grid-cols-2 gap-1 border border-white/10 bg-abyss p-1">
                {(['team', 'player'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTargetType(type)}
                    className={cn(
                      'px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] transition',
                      targetType === type
                        ? 'bg-cyan/10 text-cyan'
                        : 'text-slate-400 hover:text-slate-300'
                    )}
                  >
                    {type === 'team' ? (
                      <>
                        <Award className="mr-1.5 inline h-3 w-3" />
                        команда
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-1.5 inline h-3 w-3" />
                        игрок
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Сезон</label>
                <select
                  className="select text-xs"
                  value={seasonId}
                  onChange={(event) => {
                    setSeasonId(event.target.value)
                    setGameId('')
                  }}
                >
                  {data.scope.seasons.map((season) => (
                    <option key={season.id} value={season.id}>
                      {season.name}
                      {season.status === 'FINISHED' ? ' · архив' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Игра</label>
                <select
                  className="select text-xs"
                  value={gameId}
                  onChange={(event) => setGameId(event.target.value)}
                >
                  <option value="">Все игры (сезон)</option>
                  {data.scope.games.map((game) => (
                    <option key={game.id} value={game.id}>
                      {game.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Цель</label>
              <select
                className="select text-xs"
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
              >
                {targetType === 'team'
                  ? data.teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name} · {team.tag} · {team.total} б.
                      </option>
                    ))
                  : data.players.map((player) => (
                      <option key={player.id} value={player.id}>
                        {player.nickname}
                        {player.team ? ` · ${player.team.tag}` : ''} · {player.total} б.
                      </option>
                    ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Баллы</label>
                <input
                  className="input font-mono"
                  type="number"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  step={1}
                />
              </div>
              <div>
                <label className="label">Категория</label>
                <select
                  className="select text-xs"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="AWARD">Решение судей</option>
                  <option value="BONUS">Бонус</option>
                  <option value="PENALTY">Штраф</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[5, 10, 25, 50].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(String(value))}
                  className="border border-white/10 bg-white/[0.02] px-2.5 py-1 font-mono text-[11px] text-slate-400 transition hover:border-cyan/30 hover:text-cyan"
                >
                  +{value}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmount('-5')}
                className="border border-white/10 bg-white/[0.02] px-2.5 py-1 font-mono text-[11px] text-slate-400 transition hover:border-rose-400/30 hover:text-rose-300"
              >
                −5
              </button>
            </div>

            <div>
              <label className="label">Причина</label>
              <input
                className="input"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Например: MVP серии"
                maxLength={200}
              />
            </div>

            <div className="flex items-center justify-between border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  итог после начисления
                </div>
                <div className="mt-0.5 font-display text-lg font-black tabular-nums text-slate-200">
                  {fmtNumber(currentTotal)}
                  <span className="mx-1.5 text-slate-400">→</span>
                  <span className={delta >= 0 ? 'text-cyan' : 'text-rose-300'}>
                    {fmtNumber(projected)}
                  </span>
                </div>
              </div>
              <Zap className="h-4 w-4 text-cyan/80" />
            </div>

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

            <button
              type="submit"
              className="btn-solid w-full"
              disabled={saving || !options.length}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              {saving ? 'Начисление…' : 'Начислить баллы'}
            </button>
            {!options.length && (
              <p className="text-center text-xs text-slate-400">
                Сначала добавьте команды или игроков.
              </p>
            )}
          </form>
        </AdminCard>

        <AdminCard
          title="Текущий зачёт"
          description={`${data.scope.season?.name ?? 'Сезон'} · ${
            data.scope.game?.shortName || data.scope.game?.name || 'все игры'
          }`}
          action={
            <div className="flex gap-1">
              {(['teams', 'players'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStandingsTab(tab)}
                  className={cn(
                    'px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] transition',
                    standingsTab === tab
                      ? 'bg-cyan/10 text-cyan'
                      : 'text-slate-400 hover:text-slate-300'
                  )}
                >
                  {tab === 'teams' ? 'команды' : 'игроки'}
                </button>
              ))}
            </div>
          }
          className="xl:col-span-7"
        >
          <div>
            {standings.slice(0, 10).map((entry) => {
              const isTeam = 'name' in entry
              const accent = isTeam
                ? entry.accentColor
                : entry.team?.accentColor || '#22d3ee'
              const width = Math.max(3, Math.round((entry.total / Math.max(maxScore, 1)) * 100))
              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 border-b border-white/[0.04] px-4 py-2.5 last:border-0 sm:px-5"
                >
                  <span className="w-6 font-mono text-[11px] tabular-nums text-slate-400">
                    {String(entry.rank).padStart(2, '0')}
                  </span>
                  {isTeam ? (
                    <TeamLogo
                      name={entry.name}
                      tag={entry.tag}
                      logoUrl={entry.logoUrl}
                      accentColor={entry.accentColor}
                      className="h-8 w-8 rounded-sm"
                    />
                  ) : (
                    <PlayerAvatar
                      name={entry.nickname}
                      photoUrl={entry.photoUrl}
                      accentColor={accent}
                      className="h-8 w-8"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-display text-[11px] font-bold uppercase tracking-[0.07em] text-slate-200">
                        {isTeam ? entry.name : entry.nickname}
                        {!isTeam && entry.team && (
                          <span className="ml-2 font-mono text-[11px] text-slate-400">
                            {entry.team.tag}
                          </span>
                        )}
                      </span>
                      <span className="font-display text-sm font-black tabular-nums text-white">
                        {fmtNumber(entry.total)}
                      </span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden bg-white/[0.05]">
                      <div
                        className="h-full"
                        style={{
                          width: `${width}%`,
                          backgroundColor: accent,
                          boxShadow: `0 0 8px ${hexToRgba(accent, 0.5)}`
                        }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
            {!standings.length && (
              <div className="px-5 py-10 text-center text-sm text-slate-400">
                Данных пока нет.
              </div>
            )}
          </div>
        </AdminCard>
      </div>

      <AdminCard
        title="История начислений"
        description="Последние 200 операций. Начисления за матчи меняются через турнирную сетку."
        action={
          <Link
            href="/admin/tournament"
            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/90 hover:text-cyan"
          >
            турнир
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        }
      >
        {events.length ? (
          <div className="max-h-[52vh] overflow-auto scrollbar-thin">
            <table className="w-full min-w-[920px] text-left">
              <thead className="sticky top-0 z-10 bg-panel">
                <tr className="border-b border-white/[0.06]">
                  <th className="px-4 py-2.5 table-head">Время</th>
                  <th className="px-4 py-2.5 table-head">Кому</th>
                  <th className="px-4 py-2.5 table-head">Игра</th>
                  <th className="px-4 py-2.5 table-head">Категория</th>
                  <th className="px-4 py-2.5 table-head">Баллы</th>
                  <th className="px-4 py-2.5 table-head">Причина</th>
                  <th className="px-4 py-2.5 text-right table-head">Действие</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => {
                  const cat = categories[event.category] || categories.AWARD
                  const negative = event.amount < 0
                  return (
                    <tr
                      key={event.id}
                      className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]"
                    >
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] tabular-nums text-slate-400">
                        {fmtDate(event.createdAt, true)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-[11px] font-bold uppercase tracking-[0.06em] text-slate-200">
                            {event.player?.nickname || event.team?.name || '—'}
                          </span>
                          {event.team && (
                            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                              {event.team.tag}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        {event.game ? (
                          <span
                            className="font-mono text-[11px] uppercase tracking-[0.14em]"
                            style={{ color: event.game.accentColor }}
                          >
                            {event.game.shortName || event.game.name}
                          </span>
                        ) : (
                          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
                            сезон
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className="inline-flex items-center border px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em]"
                          style={{
                            color: cat.color,
                            borderColor: hexToRgba(cat.color, 0.25),
                            backgroundColor: hexToRgba(cat.color, 0.05)
                          }}
                        >
                          {cat.label}
                        </span>
                      </td>
                      <td
                        className={cn(
                          'px-4 py-2.5 font-mono text-[12px] font-bold tabular-nums',
                          negative ? 'text-rose-300' : 'text-cyan'
                        )}
                      >
                        {fmtSigned(event.amount)}
                      </td>
                      <td className="max-w-[320px] truncate px-4 py-2.5 text-xs text-slate-400">
                        {event.reason || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {event.matchId ? (
                          <span
                            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400"
                            title="Управляется результатом матча"
                          >
                            <CircleSlash className="h-3 w-3" />
                            auto
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => removeEvent(event)}
                            disabled={deletingId === event.id}
                            className="inline-flex h-7 items-center gap-1 border border-white/10 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40"
                            title="Отменить начисление"
                          >
                            {deletingId === event.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            отменить
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <ArrowDownRight className="mx-auto h-6 w-6 text-slate-400" />
            <p className="mt-2 text-sm text-slate-400">Начислений пока нет.</p>
          </div>
        )}
      </AdminCard>
    </div>
  )
}
