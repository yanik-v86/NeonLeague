'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  BarChart3,
  Clock,
  Crown,
  Map as MapIcon,
  PlugZap,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
  X
} from 'lucide-react'
import { PlayerAvatar } from '@/components/player-avatar'
import { TeamLogo } from '@/components/team-logo'
import type { MatchView, TeamRef, TournamentData } from '@/lib/types'
import { cn, fmtDate, fmtSigned, hexToRgba } from '@/lib/utils'

type AggregatedPlayerStat = {
  playerId: string
  nickname: string
  teamId: string
  kills: number
  deaths: number
  assists: number
  mvp: number
}

type TeamStatRow = AggregatedPlayerStat & { points: number }

function MatchStatusPill({ status }: { status: MatchView['status'] }) {
  if (status === 'LIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 border border-cyan/35 bg-cyan/10 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-cyan">
        <span className="h-1 w-1 animate-pulse-dot rounded-full bg-cyan" />
        live
      </span>
    )
  }
  if (status === 'FINISHED') {
    return (
      <span className="inline-flex items-center border border-lime/25 bg-lime/[0.07] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-lime">
        done
      </span>
    )
  }
  return (
    <span className="inline-flex items-center border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
      soon
    </span>
  )
}

function kdRatio(kills: number, deaths: number) {
  if (deaths === 0) return kills === 0 ? '0.00' : kills.toFixed(2)
  return (kills / deaths).toFixed(2)
}

function durationLabel(startedAt: string | null, finishedAt: string | null) {
  if (!startedAt || !finishedAt) return null
  const ms = new Date(finishedAt).getTime() - new Date(startedAt).getTime()
  if (!Number.isFinite(ms) || ms < 0) return null
  const minutes = Math.round(ms / 60000)
  if (minutes < 1) return '<1 мин'
  if (minutes < 60) return `${minutes} мин`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} ч ${rest} мин` : `${hours} ч`
}

export function MatchStatsModal({
  tournament,
  match,
  onClose,
  onOpenTeam
}: {
  tournament: TournamentData | null
  match: MatchView | null
  onClose: () => void
  onOpenTeam: (team: TeamRef) => void
}) {
  const [mounted, setMounted] = useState(false)
  const open = Boolean(tournament && match)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Capture the key so a fullscreen bracket underneath does not collapse too.
      event.stopPropagation()
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  const aggregatedStats = useMemo<AggregatedPlayerStat[]>(() => {
    if (!match) return []
    const map = new Map<string, AggregatedPlayerStat>()
    for (const stat of match.playerStats) {
      const current = map.get(stat.playerId)
      if (current) {
        current.kills += stat.kills
        current.deaths += stat.deaths
        current.assists += stat.assists
        current.mvp += stat.mvp
      } else {
        map.set(stat.playerId, {
          playerId: stat.playerId,
          nickname: stat.nickname,
          teamId: stat.teamId,
          kills: stat.kills,
          deaths: stat.deaths,
          assists: stat.assists,
          mvp: stat.mvp
        })
      }
    }
    return [...map.values()]
  }, [match])

  if (!open || !tournament || !match) return null

  const teamA = match.teamA
  const teamB = match.teamB
  const accentA = teamA?.accentColor || '#22d3ee'
  const accentB = teamB?.accentColor || '#e879f9'
  const winner =
    match.winnerId && match.winnerId === teamA?.id
      ? teamA
      : match.winnerId && match.winnerId === teamB?.id
        ? teamB
        : null
  const accent = winner?.accentColor || teamA?.accentColor || teamB?.accentColor || '#22d3ee'
  const round = tournament.rounds.find((item) => item.round === match.round)
  const isFinalMatch = match.round === tournament.totalRounds
  const isFinished = match.status === 'FINISHED'
  const isLive = match.status === 'LIVE'
  const isPlayed = isFinished && !match.isBye && Boolean(match.winnerId)
  const winsNeeded = (match.bestOf + 1) / 2
  const matchWinPoints = isPlayed && winner ? tournament.winPoints : 0
  const championBonus = isFinished && isFinalMatch && winner ? tournament.championPoints : 0

  const teamPoints = (team: TeamRef | null) => {
    if (!team || !winner || team.id !== winner.id) return 0
    return matchWinPoints + championBonus
  }

  const hasPlayerScoring = [
    tournament.playerWinPoints,
    tournament.playerKillPoints,
    tournament.playerAssistPoints,
    tournament.playerDeathPoints,
    tournament.playerMvpPoints
  ].some((value) => value !== 0)

  const playerPoints = (stat: AggregatedPlayerStat) => {
    if (!isPlayed || !winner) return 0
    return (
      (stat.teamId === winner.id ? tournament.playerWinPoints : 0) +
      stat.kills * tournament.playerKillPoints +
      stat.assists * tournament.playerAssistPoints +
      stat.deaths * tournament.playerDeathPoints +
      stat.mvp * tournament.playerMvpPoints
    )
  }

  const rowsFor = (teamId: string | undefined): TeamStatRow[] =>
    aggregatedStats
      .filter((stat) => stat.teamId === teamId)
      .sort(
        (a, b) =>
          b.kills - a.kills ||
          b.assists - a.assists ||
          a.deaths - b.deaths ||
          a.nickname.localeCompare(b.nickname, 'ru')
      )
      .map((stat) => ({ ...stat, points: playerPoints(stat) }))

  const teamColumns = [teamA, teamB]
    .filter((team): team is TeamRef => Boolean(team))
    .map((team) => ({
      team,
      rows: rowsFor(team.id),
      points: teamPoints(team)
    }))

  const maps = match.maps
  const sideDraw = match.sideDraw ?? []
  const totalKills = aggregatedStats.reduce((sum, stat) => sum + stat.kills, 0)
  const totalAssists = aggregatedStats.reduce((sum, stat) => sum + stat.assists, 0)
  const totalMvp = aggregatedStats.reduce((sum, stat) => sum + stat.mvp, 0)
  const duration = durationLabel(match.startedAt, match.finishedAt)
  const showPlayerPoints = isPlayed && hasPlayerScoring
  const matchLabel =
    [teamA?.name, teamB?.name].filter(Boolean).join(' — ') ||
    `матч ${match.slot + 1}`
  const winnerLabel = winner
    ? winner.name
    : isLive
      ? 'в игре'
      : isFinished && match.isBye
        ? '—'
        : '—'

  const content = (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-void/85 p-0 backdrop-blur-md sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Статистика матча ${matchLabel}`}
    >
      <div
        className="animate-rise relative max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-white/10 bg-abyss shadow-[0_0_80px_rgba(34,211,238,0.1)] scrollbar-thin sm:max-h-[88vh]"
        onClick={(event) => event.stopPropagation()}
      >
        <span
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentA}, ${accentB}, transparent)`
          }}
        />
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-30 inline-flex h-9 w-9 items-center justify-center border border-white/15 bg-void/70 text-slate-400 backdrop-blur transition hover:border-cyan/50 hover:text-cyan"
          aria-label="Закрыть"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative overflow-hidden border-b border-white/[0.06] px-5 pb-5 pt-5 sm:px-7 sm:pb-6 sm:pt-6">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 70% 130% at 0% 0%, ${hexToRgba(
                accentA,
                0.14
              )}, transparent 58%), radial-gradient(ellipse 70% 130% at 100% 0%, ${hexToRgba(
                accentB,
                0.12
              )}, transparent 58%)`
            }}
          />
          <div className="relative flex flex-wrap items-center gap-2 pr-10">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-slate-300">
              <BarChart3 className="h-3.5 w-3.5 text-cyan" />
              {round?.label || `раунд ${match.round}`} · match{' '}
              {String(match.slot + 1).padStart(2, '0')}
            </span>
            {match.isBye && (
              <span className="inline-flex items-center border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                bye
              </span>
            )}
            {isFinalMatch && (
              <span className="inline-flex items-center border border-magenta/30 bg-magenta/[0.07] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-magenta/90">
                bo{match.bestOf}
              </span>
            )}
            <MatchStatusPill status={match.status} />
          </div>

          <div className="relative mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
            <TeamSide
              team={teamA}
              accentColor={accentA}
              winner={Boolean(winner && winner.id === teamA?.id)}
              dimmed={isFinished && Boolean(winner) && winner?.id !== teamA?.id}
              points={teamPoints(teamA)}
              onOpenTeam={onOpenTeam}
            />
            <div className="flex flex-col items-center text-center">
              <div
                className="font-display text-3xl font-black leading-none tabular-nums sm:text-4xl"
                style={{ color: isLive ? accent : undefined }}
              >
                <span
                  className={cn(
                    match.status === 'SCHEDULED'
                      ? 'text-slate-500'
                      : winner && winner.id === teamA?.id
                        ? 'text-white'
                        : 'text-slate-300'
                  )}
                >
                  {match.scoreA ?? '—'}
                </span>
                <span className="mx-1.5 text-slate-500">:</span>
                <span
                  className={cn(
                    match.status === 'SCHEDULED'
                      ? 'text-slate-500'
                      : winner && winner.id === teamB?.id
                        ? 'text-white'
                        : 'text-slate-300'
                  )}
                >
                  {match.scoreB ?? '—'}
                </span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300">
                bo{match.bestOf}
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
                до {winsNeeded} {winsNeeded === 1 ? 'победы' : 'побед'}
              </div>
            </div>
            <TeamSide
              team={teamB}
              accentColor={accentB}
              winner={Boolean(winner && winner.id === teamB?.id)}
              dimmed={isFinished && Boolean(winner) && winner?.id !== teamB?.id}
              points={teamPoints(teamB)}
              onOpenTeam={onOpenTeam}
            />
          </div>
        </div>

        <div className="space-y-6 px-5 py-5 sm:px-7 sm:py-6">
          {match.isBye && (
            <div className="border border-white/10 bg-white/[0.02] px-3 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              {teamA || teamB
                ? 'bye · команда прошла в следующий раунд без соперника'
                : 'bye · пустой слот, команда не определена'}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <StatCard
              label="Победитель"
              value={winnerLabel}
              icon={<Crown className="h-3.5 w-3.5" />}
              accent={winner ? accent : undefined}
            />
            <StatCard
              label="Счёт серии"
              value={`${match.scoreA ?? '—'} : ${match.scoreB ?? '—'}`}
              hint={match.status === 'SCHEDULED' ? 'матч не начат' : `до ${winsNeeded} побед`}
              icon={<Swords className="h-3.5 w-3.5" />}
            />
            <StatCard
              label="Баллы за победу"
              value={fmtSigned(tournament.winPoints)}
              hint={isPlayed ? 'начислено победителю' : 'за матч'}
              icon={<Trophy className="h-3.5 w-3.5" />}
              accent="#a3e635"
            />
            <StatCard
              label="Бонус чемпиона"
              value={isFinalMatch ? fmtSigned(tournament.championPoints) : '—'}
              hint={isFinalMatch ? 'за титул' : 'только финал'}
              icon={<Sparkles className="h-3.5 w-3.5" />}
              accent={isFinalMatch ? '#e879f9' : undefined}
            />
          </div>

          <section>
            <SectionHeader
              icon={<MapIcon className="h-4 w-4 text-cyan/90" />}
              title="карты"
              meta={
                maps.length > 0
                  ? `${maps.length} ${maps.length === 1 ? 'map' : 'maps'}`
                  : undefined
              }
            />
            {maps.length > 0 ? (
              <div className="space-y-1.5">
                {maps.map((map) => {
                  const draw = sideDraw.find((entry) => entry.mapNumber === map.mapNumber)
                  const sideA = map.sideA || draw?.sideA
                  const sideB = map.sideB || draw?.sideB
                  const teamAWonMap = map.scoreA > map.scoreB
                  return (
                    <div
                      key={map.mapNumber}
                      className="relative flex items-center gap-3 overflow-hidden border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
                    >
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 w-0.5"
                        style={{
                          backgroundColor: teamAWonMap ? accentA : accentB
                        }}
                      />
                      <span className="inline-flex h-7 w-8 shrink-0 items-center justify-center border border-white/10 bg-void/50 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-slate-300">
                        M{map.mapNumber}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-[12px] font-bold uppercase tracking-[0.08em] text-slate-200">
                          {map.mapName || 'Карта'}
                        </div>
                        {sideA && sideB && (
                          <div className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
                            {teamA?.tag ?? 'A'}: {sideA} · {teamB?.tag ?? 'B'}: {sideB}
                          </div>
                        )}
                      </div>
                      <div className="whitespace-nowrap font-mono text-sm font-bold tabular-nums">
                        <span className={teamAWonMap ? 'text-white' : 'text-slate-400'}>
                          {map.scoreA}
                        </span>
                        <span className="mx-1 text-slate-500">:</span>
                        <span className={!teamAWonMap ? 'text-white' : 'text-slate-400'}>
                          {map.scoreB}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyNote>
                {match.status === 'SCHEDULED'
                  ? 'Матч ещё не начат — результаты карт появятся после старта'
                  : 'Результаты карт пока не поступили'}
              </EmptyNote>
            )}
            {maps.length === 0 && sideDraw.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sideDraw.map((entry) => (
                  <span
                    key={entry.mapNumber}
                    className="inline-flex items-center border border-white/10 bg-white/[0.02] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400"
                  >
                    M{entry.mapNumber} · {teamA?.tag ?? 'A'}: {entry.sideA} /{' '}
                    {teamB?.tag ?? 'B'}: {entry.sideB}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionHeader
              icon={<Users className="h-4 w-4 text-cyan/90" />}
              title="статистика игроков"
              meta={
                aggregatedStats.length > 0
                  ? `${aggregatedStats.length} игроков · K ${totalKills} · A ${totalAssists}${
                      totalMvp > 0 ? ` · MVP ${totalMvp}` : ''
                    }`
                  : undefined
              }
            />
            {aggregatedStats.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {teamColumns.map(({ team, rows, points }) => (
                  <TeamStatsCard
                    key={team.id}
                    team={team}
                    rows={rows}
                    showPoints={showPlayerPoints}
                    teamPoints={isFinished ? points : 0}
                  />
                ))}
              </div>
            ) : (
              <EmptyNote>
                {match.status === 'SCHEDULED'
                  ? 'Статистика игроков появится после начала матча'
                  : 'Статистика игроков пока не поступила'}
              </EmptyNote>
            )}
          </section>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-cyan/80" />
              {match.scheduledAt
                ? `${fmtDate(match.scheduledAt, true)} MSK`
                : 'время уточняется'}
            </span>
            {duration && <span>длительность {duration}</span>}
            {match.apiClient && (
              <span className="inline-flex items-center gap-1.5">
                <PlugZap className="h-3.5 w-3.5 text-cyan/80" />
                {match.apiClient.name}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )

  return mounted ? createPortal(content, document.body) : content
}

function TeamSide({
  team,
  accentColor,
  winner,
  dimmed,
  points,
  onOpenTeam
}: {
  team: TeamRef | null
  accentColor: string
  winner: boolean
  dimmed: boolean
  points: number
  onOpenTeam: (team: TeamRef) => void
}) {
  if (!team) {
    return (
      <div className="flex min-w-0 flex-col items-center gap-2 opacity-70">
        <span className="h-14 w-14 border border-dashed border-white/10 sm:h-16 sm:w-16" />
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
          ожидание
        </span>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => onOpenTeam(team)}
      title={`Открыть профиль команды ${team.name}`}
      className="group flex min-w-0 flex-col items-center gap-2 text-center focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan/60"
    >
      <TeamLogo
        name={team.name}
        tag={team.tag}
        logoUrl={team.logoUrl}
        accentColor={accentColor}
        className={cn(
          'h-14 w-14 rounded-md transition sm:h-16 sm:w-16',
          dimmed && 'opacity-70 group-hover:opacity-100'
        )}
      />
      <div className="min-w-0 max-w-full">
        <div
          className={cn(
            'truncate font-display text-xs font-bold uppercase tracking-[0.06em] transition-colors group-hover:text-cyan sm:text-sm',
            winner ? 'text-white' : 'text-slate-300'
          )}
        >
          {team.name}
        </div>
        <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
          {team.tag}
        </div>
      </div>
      {(winner || points > 0) && (
        <div className="flex flex-wrap items-center justify-center gap-1">
          {winner && (
            <span className="inline-flex items-center gap-1 border border-amber-300/30 bg-amber-300/[0.07] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-amber-200">
              <Crown className="h-2.5 w-2.5" />
              победитель
            </span>
          )}
          {points > 0 && (
            <span className="inline-flex items-center gap-1 border border-lime/30 bg-lime/[0.08] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-lime">
              <Trophy className="h-2.5 w-2.5" />
              {fmtSigned(points)} баллов
            </span>
          )}
        </div>
      )}
    </button>
  )
}

function TeamStatsCard({
  team,
  rows,
  showPoints,
  teamPoints
}: {
  team: TeamRef
  rows: TeamStatRow[]
  showPoints: boolean
  teamPoints: number
}) {
  const gridClass =
    'grid grid-cols-[minmax(0,1fr)_1.75rem_1.75rem_1.75rem_2.75rem_3rem] items-center gap-1'
  return (
    <div className="border border-white/[0.07] bg-white/[0.02]">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <TeamLogo
            name={team.name}
            tag={team.tag}
            logoUrl={team.logoUrl}
            accentColor={team.accentColor}
            className="h-6 w-6 rounded-[2px]"
          />
          <span className="truncate font-display text-[11px] font-bold uppercase tracking-[0.08em] text-slate-200">
            {team.name}
          </span>
        </div>
        {teamPoints > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-bold tabular-nums text-lime">
            <Trophy className="h-3 w-3" />
            {fmtSigned(teamPoints)}
          </span>
        )}
      </div>
      {rows.length > 0 ? (
        <div className="px-3 py-2">
          <div
            className={cn(
              gridClass,
              'pb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400'
            )}
          >
            <span>игрок</span>
            <span className="text-right" title="Убийства">
              K
            </span>
            <span className="text-right" title="Смерти">
              D
            </span>
            <span className="text-right" title="Помощь">
              A
            </span>
            <span className="text-right" title="Убийства / смерти">
              K/D
            </span>
            <span className="text-right">очки</span>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {rows.map((stat) => (
              <div key={stat.playerId} className={cn(gridClass, 'py-1.5 font-mono text-[11px]')}>
                <div className="flex min-w-0 items-center gap-1.5">
                  <PlayerAvatar
                    name={stat.nickname}
                    accentColor={team.accentColor}
                    className="h-6 w-6"
                  />
                  <span className="truncate text-slate-200">{stat.nickname}</span>
                  {stat.mvp > 0 && (
                    <span
                      className="inline-flex shrink-0 items-center gap-0.5 border border-amber-300/30 bg-amber-300/[0.08] px-1 font-mono text-[9px] font-bold text-amber-200"
                      title={`MVP × ${stat.mvp}`}
                    >
                      <Star className="h-2.5 w-2.5" />
                      {stat.mvp}
                    </span>
                  )}
                </div>
                <span className="text-right tabular-nums text-slate-300">{stat.kills}</span>
                <span className="text-right tabular-nums text-slate-400">{stat.deaths}</span>
                <span className="text-right tabular-nums text-slate-300">{stat.assists}</span>
                <span className="text-right tabular-nums text-slate-400">
                  {kdRatio(stat.kills, stat.deaths)}
                </span>
                <span
                  className={cn(
                    'text-right font-bold tabular-nums',
                    showPoints && stat.points > 0
                      ? 'text-lime'
                      : showPoints && stat.points < 0
                        ? 'text-rose-300'
                        : 'text-slate-500'
                  )}
                >
                  {showPoints ? fmtSigned(stat.points) : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="px-3 py-4 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
          нет статистики игроков
        </div>
      )}
    </div>
  )
}

function SectionHeader({
  icon,
  title,
  meta
}: {
  icon: ReactNode
  title: string
  meta?: string
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {icon}
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
          {title}
        </span>
      </div>
      {meta && (
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
          {meta}
        </span>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  hint,
  icon,
  accent
}: {
  label: string
  value: string
  hint?: string
  icon: ReactNode
  accent?: string
}) {
  return (
    <div className="border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
        <span className="truncate">{label}</span>
        <span style={{ color: accent ? hexToRgba(accent, 0.8) : undefined }}>{icon}</span>
      </div>
      <div
        className="mt-1 truncate font-display text-sm font-black uppercase tracking-[0.04em]"
        style={{ color: accent }}
      >
        {value}
      </div>
      {hint && (
        <div className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
          {hint}
        </div>
      )}
    </div>
  )
}

function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <div className="border border-dashed border-white/10 bg-white/[0.01] px-3 py-4 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
      {children}
    </div>
  )
}
