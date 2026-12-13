'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import useSWR from 'swr'
import {
  AlertTriangle,
  Check,
  GitBranch,
  Loader2,
  RefreshCcw,
  Save,
  Shield,
  Sparkles,
  Trophy,
  X
} from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import { TeamLogo } from '@/components/team-logo'
import type { MatchView, TournamentData } from '@/lib/types'
import { cn, fmtDate, fmtNumber, hexToRgba, plural } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((response) => response.json())

const bestOfOptions = [1, 3, 5, 7]

const defaultFormats = [5, 5, 3, 3, 3]

const formatPresets = [
  { id: 'ladder', label: 'Лестница', values: [5, 5, 3, 3, 3] },
  { id: 'bo5', label: 'До 3 побед', values: [5, 5, 5, 5, 5] },
  { id: 'bo3', label: 'До 2 побед', values: [3, 3, 3, 3, 3] },
  { id: 'bo1', label: 'До 1 победы', values: [1, 1, 1, 1, 1] }
] as const

const depthLabels = ['Финал', 'Полуфинал', 'Четвертьфинал', '1/8 финала', '1/16 финала']

function parseFormats(value: string | null | undefined) {
  const source = value && value.trim() ? value : defaultFormats.join(',')
  const formats = source
    .split(',')
    .map((item) => {
      const parsed = Number(item.trim())
      return bestOfOptions.includes(parsed) ? parsed : 3
    })
  while (formats.length < 5) formats.push(3)
  return formats.slice(0, 5)
}

function depthLabel(depth: number) {
  return depthLabels[depth] ?? `Раунд ${depth + 1}`
}

function formatLabel(value: number | string) {
  const bestOf = Number(value)
  const wins = (bestOf + 1) / 2
  return `BO${bestOf} · до ${wins} ${plural(wins, 'победы', 'побед', 'побед')}`
}

export type TournamentTeam = {
  id: string
  name: string
  tag: string
  logoUrl: string | null
  accentColor: string
  seed: number | null
}

function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function MatchEditor({
  match,
  totalRounds,
  teams,
  onSaved
}: {
  match: MatchView
  totalRounds: number
  teams: TournamentTeam[]
  onSaved: () => Promise<void> | void
}) {
  const [scoreA, setScoreA] = useState(match.scoreA === null ? '' : String(match.scoreA))
  const [scoreB, setScoreB] = useState(match.scoreB === null ? '' : String(match.scoreB))
  const [status, setStatus] = useState(match.status)
  const [bestOf, setBestOf] = useState(String(match.bestOf))
  const [scheduledAt, setScheduledAt] = useState(toLocalInput(match.scheduledAt))
  const [teamAId, setTeamAId] = useState(match.teamA?.id || '')
  const [teamBId, setTeamBId] = useState(match.teamB?.id || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const isFinal = match.round === totalRounds
  const winnerInfo =
    scoreA !== '' && scoreB !== '' && Number(scoreA) !== Number(scoreB)
      ? Number(scoreA) > Number(scoreB)
        ? match.teamA?.name
        : match.teamB?.name
      : null

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const payload = {
        scoreA: status === 'FINISHED' && match.isBye ? null : scoreA === '' ? null : Number(scoreA),
        scoreB: status === 'FINISHED' && match.isBye ? null : scoreB === '' ? null : Number(scoreB),
        status,
        bestOf: Number(bestOf),
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        ...(match.round === 1
          ? { teamAId: teamAId || null, teamBId: teamBId || null }
          : {})
      }
      const response = await fetch(`/api/admin/matches/${match.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось сохранить матч')
        return
      }
      setSaved(true)
      await onSaved()
      window.setTimeout(() => setSaved(false), 2000)
    } catch {
      setError('Сервер недоступен')
    } finally {
      setSaving(false)
    }
  }

  const stage = isFinal
    ? 'GRAND FINAL'
    : match.round === totalRounds - 1
      ? 'SEMIFINAL'
      : match.round === totalRounds - 2
        ? 'QUARTERFINAL'
        : `ROUND ${match.round}`

  return (
    <form
      onSubmit={submit}
      className={cn(
        'relative border bg-abyss p-3 transition-colors',
        match.status === 'LIVE'
          ? 'border-cyan/35'
          : isFinal
            ? 'border-magenta/25'
            : 'border-white/[0.07]'
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.05] pb-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
            {stage} · M{String(match.slot + 1).padStart(2, '0')}
          </span>
          {match.isBye && (
            <span className="border border-white/10 bg-white/[0.02] px-1 py-0.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              bye
            </span>
          )}
        </div>
        <select
          className="h-6 border border-white/10 bg-panel px-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-slate-300 outline-none focus:border-cyan/50"
          value={status}
          onChange={(event) => setStatus(event.target.value as MatchView['status'])}
        >
          <option value="SCHEDULED">scheduled</option>
          <option value="LIVE">live</option>
          <option value="FINISHED">finished</option>
        </select>
      </div>

      <div className="mt-2.5 space-y-1.5">
        {[0, 1].map((side) => {
          const team = side === 0 ? match.teamA : match.teamB
          const selectedId = side === 0 ? teamAId : teamBId
          const setSelected = side === 0 ? setTeamAId : setTeamBId
          const score = side === 0 ? scoreA : scoreB
          const setScore = side === 0 ? setScoreA : setScoreB
          const isWinner = match.winnerId && team && match.winnerId === team.id
          return (
            <div key={side} className="flex items-center gap-2">
              {match.round === 1 ? (
                <select
                  className="h-8 min-w-0 flex-1 border border-white/10 bg-panel px-2 font-mono text-[11px] uppercase tracking-[0.08em] text-slate-300 outline-none focus:border-cyan/50"
                  value={selectedId}
                  onChange={(event) => setSelected(event.target.value)}
                >
                  <option value="">— ожидание —</option>
                  {teams.map((teamOption) => (
                    <option
                      key={teamOption.id}
                      value={teamOption.id}
                      disabled={
                        (side === 0 ? teamBId : teamAId) === teamOption.id
                      }
                    >
                      {teamOption.name} · {teamOption.tag}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex h-8 min-w-0 flex-1 items-center gap-2 border border-white/[0.06] bg-white/[0.015] px-2">
                  {team ? (
                    <>
                      <TeamLogo
                        name={team.name}
                        tag={team.tag}
                        logoUrl={team.logoUrl}
                        accentColor={team.accentColor}
                        className="h-5 w-5 rounded-[2px]"
                      />
                      <span
                        className={cn(
                          'truncate font-display text-[11px] font-bold uppercase tracking-[0.06em]',
                          isWinner ? 'text-white' : 'text-slate-400'
                        )}
                      >
                        {team.name}
                      </span>
                    </>
                  ) : (
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                      ожидание победителя
                    </span>
                  )}
                </div>
              )}
              <input
                type="number"
                min={0}
                max={(Number(bestOf) + 1) / 2}
                className="h-8 w-12 border border-white/10 bg-panel text-center font-mono text-sm font-bold tabular-nums text-white outline-none focus:border-cyan/50 disabled:opacity-30"
                value={score}
                onChange={(event) => setScore(event.target.value)}
                disabled={match.isBye && status === 'FINISHED'}
                placeholder="–"
                aria-label={`Счёт ${side === 0 ? 'команды A' : 'команды B'}`}
              />
            </div>
          )
        })}
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
            формат
          </label>
          <select
            className="h-7 w-full border border-white/10 bg-panel px-1.5 font-mono text-[11px] text-slate-300 outline-none focus:border-cyan/50"
            value={bestOf}
            onChange={(event) => setBestOf(event.target.value)}
          >
            {bestOfOptions.map((option) => (
              <option key={option} value={option}>
                {formatLabel(option)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
            время
          </label>
          <input
            type="datetime-local"
            className="h-7 w-full border border-white/10 bg-panel px-1.5 font-mono text-[11px] text-slate-300 outline-none focus:border-cyan/50"
            value={scheduledAt}
            onChange={(event) => setScheduledAt(event.target.value)}
          />
        </div>
      </div>

      {winnerInfo && status === 'FINISHED' && (
        <div className="mt-2 truncate font-mono text-[11px] uppercase tracking-[0.12em] text-lime/90">
          winner → {winnerInfo}
        </div>
      )}
      {error && (
        <div className="mt-2 flex items-start gap-1.5 border border-rose-500/30 bg-rose-500/[0.06] px-2 py-1.5 text-[11px] text-rose-300">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
          {error}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          {match.scheduledAt ? fmtDate(match.scheduledAt, true) : 'нет даты'}
        </span>
        <button
          type="submit"
          className={cn(
            'inline-flex h-7 items-center gap-1.5 border px-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] transition disabled:opacity-50',
            saved
              ? 'border-lime/40 bg-lime/[0.08] text-lime'
              : 'border-cyan/30 bg-cyan/[0.05] text-cyan hover:bg-cyan/10'
          )}
          disabled={saving}
        >
          {saving ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : saved ? (
            <Check className="h-3 w-3" />
          ) : (
            <Save className="h-3 w-3" />
          )}
          {saving ? '…' : saved ? 'saved' : 'save'}
        </button>
      </div>
    </form>
  )
}

export function TournamentManager({
  initialTournament,
  teams
}: {
  initialTournament: TournamentData | null
  teams: TournamentTeam[]
}) {
  const router = useRouter()
  const { data, mutate } = useSWR<{ tournament: TournamentData | null }>(
    '/api/public/tournament',
    fetcher,
    {
      fallbackData: { tournament: initialTournament },
      refreshInterval: 20000,
      keepPreviousData: true
    }
  )
  const tournament = data?.tournament ?? null

  const [name, setName] = useState(tournament?.name || 'PLAYOFFS')
  const [subtitle, setSubtitle] = useState(tournament?.subtitle || '')
  const [status, setStatus] = useState(tournament?.status || 'DRAFT')
  const [bracketSize, setBracketSize] = useState(String(tournament?.bracketSize || 8))
  const [winPoints, setWinPoints] = useState(String(tournament?.winPoints ?? 3))
  const [formats, setFormats] = useState<number[]>(parseFormats(tournament?.bestOfByDepth))
  const [savingSettings, setSavingSettings] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  )

  const matches = tournament?.rounds.flatMap((round) => round.matches) ?? []
  const realMatches = matches.filter((match) => !match.isBye)
  const hasMatches = matches.length > 0
  const finished = realMatches.filter((match) => match.status === 'FINISHED').length
  const progress = realMatches.length
    ? Math.round((finished / realMatches.length) * 100)
    : 0
  const totalRounds = Math.max(1, Math.round(Math.log2(Number(bracketSize) || 8)))
  const activePreset = formatPresets.find((preset) =>
    preset.values.every((value, index) => value === formats[index])
  )

  const saveSettings = async (event: React.FormEvent) => {
    event.preventDefault()
    setSavingSettings(true)
    setMessage(null)
    try {
      const response = await fetch('/api/admin/tournament', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          subtitle: subtitle || null,
          status,
          bracketSize: Number(bracketSize),
          winPoints: Number(winPoints),
          bestOfByDepth: formats
        })
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось сохранить настройки' })
        return
      }
      setMessage({ type: 'ok', text: 'Параметры турнира сохранены' })
      await mutate()
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setSavingSettings(false)
    }
  }

  const generate = async () => {
    if (
      hasMatches &&
      !window.confirm(
        'Сформировать сетку заново? Текущие матчи, счёт и автоматические баллы будут удалены.'
      )
    ) {
      return
    }
    setGenerating(true)
    setMessage(null)
    try {
      const response = await fetch('/api/admin/tournament/generate', { method: 'POST' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось сформировать сетку' })
        return
      }
      setMessage({ type: 'ok', text: 'Сетка сформирована. Назначайте результаты матчей.' })
      await mutate()
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setGenerating(false)
    }
  }

  const reset = async () => {
    if (!hasMatches) return
    if (
      !window.confirm(
        'Сбросить сетку? Все матчи и автоматические баллы за победы будут удалены.'
      )
    ) {
      return
    }
    setResetting(true)
    setMessage(null)
    try {
      const response = await fetch('/api/admin/tournament/reset', { method: 'POST' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: payload.error || 'Не удалось сбросить сетку' })
        return
      }
      setMessage({ type: 'ok', text: 'Сетка сброшена' })
      await mutate()
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setResetting(false)
    }
  }

  const afterMatchSaved = async () => {
    await mutate()
    router.refresh()
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-12">
        <AdminCard
          title="Параметры турнира"
          description="Формат, статус и баллы за победу"
          className="xl:col-span-5"
        >
          <form onSubmit={saveSettings} className="space-y-4 p-4 sm:p-5">
            <div>
              <label className="label" htmlFor="tournament-name">
                Название турнира
              </label>
              <input
                id="tournament-name"
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={100}
              />
            </div>
            <div>
              <label className="label" htmlFor="tournament-subtitle">
                Подзаголовок
              </label>
              <input
                id="tournament-subtitle"
                className="input"
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                placeholder="Плей-офф сезона 04"
                maxLength={200}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="tournament-status">
                  Статус
                </label>
                <select
                  id="tournament-status"
                  className="select text-xs"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as 'DRAFT' | 'LIVE' | 'FINISHED')}
                >
                  <option value="DRAFT">Черновик</option>
                  <option value="LIVE">Live</option>
                  <option value="FINISHED">Завершён</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="tournament-size">
                  Размер сетки
                </label>
                <select
                  id="tournament-size"
                  className="select text-xs"
                  value={bracketSize}
                  onChange={(event) => setBracketSize(event.target.value)}
                  disabled={hasMatches}
                  title={
                    hasMatches
                      ? 'Сначала сбросьте сетку, чтобы изменить размер'
                      : undefined
                  }
                >
                  {[2, 4, 8, 16, 32].map((size) => (
                    <option key={size} value={size}>
                      {size} команд
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <span className="label">Формат по раундам</span>
              <div className="flex flex-wrap gap-1.5">
                {formatPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setFormats([...preset.values])}
                    className={cn(
                      'border px-2 py-1 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors',
                      activePreset?.id === preset.id
                        ? 'border-cyan/60 bg-cyan/10 text-cyan'
                        : 'border-white/10 bg-panel text-slate-400 hover:border-white/25 hover:text-slate-200'
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: totalRounds }, (_, depth) => (
                <div key={depth}>
                  <label className="label" htmlFor={`tournament-format-${depth}`}>
                    {depthLabel(depth)}
                  </label>
                  <select
                    id={`tournament-format-${depth}`}
                    className="select text-xs"
                    value={formats[depth]}
                    onChange={(event) =>
                      setFormats((current) =>
                        current.map((item, index) =>
                          index === depth ? Number(event.target.value) : item
                        )
                      )
                    }
                  >
                    {bestOfOptions.map((option) => (
                      <option key={option} value={option}>
                        {formatLabel(option)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              применяется к незавершённым матчам; сыгранные сохраняют свой формат
            </p>
            <div>
              <label className="label" htmlFor="tournament-points">
                Баллы за победу в матче
              </label>
              <input
                id="tournament-points"
                type="number"
                min={0}
                max={100}
                className="input w-28 font-mono"
                value={winPoints}
                onChange={(event) => setWinPoints(event.target.value)}
              />
              <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                автоматически начисляются команде-победителю
              </p>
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

            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn-solid flex-1" disabled={savingSettings}>
                {savingSettings ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Сохранить
              </button>
              <button
                type="button"
                onClick={generate}
                className="btn-primary"
                disabled={generating}
              >
                {generating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <GitBranch className="h-3.5 w-3.5" />
                )}
                {hasMatches ? 'Пересоздать' : 'Сформировать сетку'}
              </button>
            </div>
            <p className="font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-slate-400">
              {teams.length} команд · сетка {bracketSize} · победа +{winPoints} б. ·{' '}
              {activePreset?.label ?? 'свой набор'}
            </p>
          </form>
        </AdminCard>

        <div className="space-y-5 xl:col-span-7">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Команд', value: fmtNumber(teams.length), color: '#22d3ee' },
              { label: 'Матчей', value: `${finished}/${realMatches.length}`, color: '#a3e635' },
              { label: 'Прогресс', value: `${progress}%`, color: '#e879f9' },
              {
                label: 'Чемпион',
                value: tournament?.champion?.tag || 'TBD',
                color: '#fbbf24'
              }
            ].map((stat) => (
              <div
                key={stat.label}
                className="border border-white/[0.07] bg-abyss/80 px-3 py-3"
              >
                <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  {stat.label}
                </div>
                <div
                  className="mt-1 font-display text-xl font-black tabular-nums text-white"
                  style={{ color: stat.color }}
                >
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <AdminCard title="Прогресс плей-офф">
            <div className="p-4">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                <span>{tournament?.name || 'Турнир'}</span>
                <span>{progress}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden bg-white/[0.05]">
                <div
                  className="h-full bg-gradient-to-r from-cyan/40 to-cyan transition-all duration-500"
                  style={{ width: `${progress}%`, boxShadow: '0 0 12px rgba(34,211,238,0.5)' }}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {tournament?.rounds.map((round) => {
                  const roundMatches = round.matches.filter((match) => !match.isBye)
                  const done = roundMatches.filter((m) => m.status === 'FINISHED').length
                  return (
                    <div
                      key={round.round}
                      className="border border-white/[0.06] bg-white/[0.015] px-2.5 py-2"
                    >
                      <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/75">
                        {round.shortLabel}
                      </div>
                      <div className="mt-1 font-display text-[11px] font-bold uppercase tracking-[0.06em] text-slate-400">
                        {done}/{roundMatches.length}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Как работает сетка">
            <div className="grid gap-3 p-4 text-sm text-slate-400 sm:grid-cols-2">
              <div className="flex gap-2">
                <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-cyan/80" />
                <p>
                  Победитель матча автоматически занимает слот в следующем раунде.
                  Изменение счёта пересобирает всю ветку до финала.
                </p>
              </div>
              <div className="flex gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-magenta/80" />
                <p>
                  За завершённый матч команда получает +{tournament?.winPoints ?? 0} баллов.
                  Баллы удаляются при отмене результата.
                </p>
              </div>
              <div className="flex gap-2">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-lime/80" />
                <p>
                  При нехватке команд создаются BYE-слоты: сильная команда проходит дальше
                  автоматически.
                </p>
              </div>
              <div className="flex gap-2">
                <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-amber-300/80" />
                <p>
                  Финал можно завершить только при обоих участниках. Победитель финала
                  становится чемпионом.
                </p>
              </div>
            </div>
          </AdminCard>
        </div>
      </div>

      {tournament && hasMatches ? (
        <div className="space-y-5">
          {tournament.rounds.map((round) => (
            <AdminCard
              key={round.round}
              title={round.label}
              description={`${round.matches.filter((m) => !m.isBye).length} матчей · ${round.shortLabel}`}
            >
              <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
                {round.matches.map((match) => (
                  <MatchEditor
                    key={`${match.id}-${match.status}-${match.teamA?.id}-${match.teamB?.id}-${match.scoreA}-${match.scoreB}-${match.scheduledAt}`}
                    match={match}
                    totalRounds={tournament.totalRounds}
                    teams={teams}
                    onSaved={afterMatchSaved}
                  />
                ))}
              </div>
            </AdminCard>
          ))}
        </div>
      ) : (
        <AdminCard>
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <GitBranch className="h-9 w-9 text-cyan/70" />
            <p className="font-display text-sm uppercase tracking-[0.14em] text-slate-300">
              Сетка не сформирована
            </p>
            <p className="max-w-md text-sm text-slate-400">
              Проверьте размер сетки и количество команд, затем нажмите
              «Сформировать сетку». Команды распределятся по посеву.
            </p>
            <button
              type="button"
              onClick={generate}
              className="btn-primary mt-1"
              disabled={generating || teams.length < 2}
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <GitBranch className="h-3.5 w-3.5" />
              )}
              Сформировать сетку
            </button>
            {teams.length < 2 && (
              <p className="text-xs text-amber-300/80">Нужно минимум 2 команды.</p>
            )}
          </div>
        </AdminCard>
      )}

      {hasMatches && (
        <div className="flex flex-col gap-3 border border-rose-500/20 bg-rose-500/[0.02] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400/70" />
            <div>
              <div className="font-display text-[11px] font-bold uppercase tracking-[0.1em] text-rose-300/90">
                Опасная зона
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Сброс удалит все матчи и автоматические турнирные баллы. Команды и ручные
                начисления останутся.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={reset}
            className="btn-danger shrink-0"
            disabled={resetting}
          >
            {resetting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCcw className="h-3.5 w-3.5" />
            )}
            Сбросить сетку
          </button>
        </div>
      )}
    </div>
  )
}
