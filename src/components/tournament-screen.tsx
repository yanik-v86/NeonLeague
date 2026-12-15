'use client'

import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import useSWR from 'swr'
import {
  BarChart3,
  CalendarDays,
  Crown,
  Gamepad2,
  GitBranch,
  MapPin,
  Maximize2,
  Minimize2,
  Radio,
  Sparkles,
  Swords,
  Trophy,
  Zap
} from 'lucide-react'
import { MatchStatsModal } from '@/components/match-stats-modal'
import { LiveBadge } from '@/components/realtime-provider'
import { ScopeSwitcher } from '@/components/scope-switcher'
import { TeamLogo } from '@/components/team-logo'
import { TeamProfileModal } from '@/components/team-profile-modal'
import type { AppSettings } from '@/lib/settings'
import type {
  MatchView,
  ScopeSelection,
  TeamRef,
  TeamStanding,
  TournamentData
} from '@/lib/types'
import { cn, fmtDate, hexToRgba, isSafeImageUrl } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((response) => response.json())

function StatusPill({ status }: { status: MatchView['status'] }) {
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

function MatchTeamRow({
  team,
  score,
  winner,
  live,
  placeholder,
  onOpen
}: {
  team: MatchView['teamA']
  score: number | null
  winner: boolean
  live: boolean
  placeholder: string
  onOpen?: (team: TeamRef) => void
}) {
  if (!team) {
    return (
      <div className="flex items-center gap-2 border border-dashed border-white/[0.06] bg-white/[0.01] px-2 py-1.5">
        <span className="h-6 w-6 border border-dashed border-white/10" />
        <span className="flex-1 truncate font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          {placeholder}
        </span>
        <span className="font-mono text-xs tabular-nums text-slate-400">—</span>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => onOpen?.(team)}
      title={`Открыть профиль команды ${team.name}`}
      className={cn(
        'flex w-full items-center gap-2 border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan/60',
        'hover:border-cyan/30 hover:bg-white/[0.06]',
        winner
          ? 'border-white/10 bg-white/[0.05]'
          : 'border-transparent bg-white/[0.015] opacity-90 hover:opacity-100'
      )}
      style={
        winner
          ? { boxShadow: `inset 2px 0 0 ${team.accentColor}` }
          : undefined
      }
    >
      <TeamLogo
        name={team.name}
        tag={team.tag}
        logoUrl={team.logoUrl}
        accentColor={team.accentColor}
        className="h-6 w-6 rounded-[2px]"
      />
      <span
        className={cn(
          'min-w-0 flex-1 truncate font-display text-[11px] font-bold uppercase tracking-[0.06em]',
          winner ? 'text-white' : 'text-slate-400'
        )}
      >
        {team.name}
      </span>
      <span
        className={cn(
          'min-w-[18px] text-right font-mono text-sm font-bold tabular-nums',
          winner ? 'text-white' : live ? 'text-cyan/80' : 'text-slate-400'
        )}
      >
        {score ?? '—'}
      </span>
    </button>
  )
}

function MatchCard({
  match,
  isFinal,
  showConnector,
  onOpenTeam,
  onOpenMatch
}: {
  match: MatchView
  isFinal: boolean
  showConnector: boolean
  onOpenTeam: (team: TeamRef) => void
  onOpenMatch: (matchId: string) => void
}) {
  const finished = match.status === 'FINISHED'
  const live = match.status === 'LIVE'
  const accent = match.teamA?.accentColor || match.teamB?.accentColor || '#22d3ee'

  return (
    <div
      className={cn(
        'group relative border bg-abyss/90 p-2 transition-all duration-300 hover:z-10 hover:-translate-y-0.5',
        live
          ? 'border-cyan/40 shadow-[0_0_24px_rgba(34,211,238,0.1)]'
          : isFinal
            ? 'border-magenta/30'
            : 'border-white/[0.08] hover:border-white/20'
      )}
    >
      {showConnector && (
        <span className="pointer-events-none absolute left-full top-1/2 hidden h-px w-3 bg-gradient-to-r from-cyan/40 to-transparent sm:block" />
      )}
      <button
        type="button"
        onClick={() => onOpenMatch(match.id)}
        title="Открыть статистику матча"
        aria-label={`Статистика матча ${String(match.slot + 1).padStart(2, '0')}`}
        className="group/head flex w-full items-center justify-between gap-2 px-0.5 pb-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan/60"
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400 transition-colors group-hover/head:text-cyan">
          match {String(match.slot + 1).padStart(2, '0')}
          {match.isBye ? ' · bye' : ''}
        </span>
        <span className="flex items-center gap-1.5">
          {isFinal && (
            <span
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-magenta/80"
              title={`до ${(match.bestOf + 1) / 2} побед`}
            >
              bo{match.bestOf}
            </span>
          )}
          <StatusPill status={match.status} />
          <BarChart3 className="h-3 w-3 text-slate-500 transition-colors group-hover/head:text-cyan" />
        </span>
      </button>
      <div className="space-y-1">
        <MatchTeamRow
          team={match.teamA}
          score={match.scoreA}
          winner={finished && match.winnerId === match.teamA?.id}
          live={live}
          placeholder="ожидание"
          onOpen={onOpenTeam}
        />
        <MatchTeamRow
          team={match.teamB}
          score={match.scoreB}
          winner={finished && match.winnerId === match.teamB?.id}
          live={live}
          placeholder="ожидание"
          onOpen={onOpenTeam}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
        <span className="truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          {match.scheduledAt ? `${fmtDate(match.scheduledAt, true)} MSK` : 'время уточняется'}
        </span>
        {!isFinal && (
          <span
            className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400"
            title={`до ${(match.bestOf + 1) / 2} побед`}
          >
            bo{match.bestOf}
          </span>
        )}
      </div>
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-60"
        style={{
          background: `linear-gradient(90deg, transparent, ${hexToRgba(accent, live ? 0.9 : 0.35)}, transparent)`
        }}
      />
    </div>
  )
}

function Bracket({
  tournament,
  gameName,
  onOpenTeam,
  onOpenMatch
}: {
  tournament: TournamentData
  gameName: string | null
  onOpenTeam: (team: TeamRef) => void
  onOpenMatch: (matchId: string) => void
}) {
  const firstRoundMatches = tournament.rounds[0]?.matches.length ?? 4
  const bracketHeight = Math.max(540, firstRoundMatches * 142)
  const champion = tournament.champion
  const championStats = champion
    ? (() => {
        const matches = tournament.rounds.flatMap((round) => round.matches)
        const wins = matches.filter(
          (match) =>
            match.status === 'FINISHED' &&
            !match.isBye &&
            match.winnerId === champion.id
        ).length
        const points = wins * tournament.winPoints + tournament.championPoints
        const playedMaps = matches
          .filter((match) => !match.isBye)
          .flatMap((match) => match.maps.map((map) => ({ match, map })))
        const totalMaps = playedMaps.length
        const mapWins = playedMaps.filter(({ match, map }) => {
          if (match.status !== 'FINISHED') return false
          const isTeamA = match.teamA?.id === champion.id
          const isTeamB = match.teamB?.id === champion.id
          if (!isTeamA && !isTeamB) return false
          return isTeamA ? map.scoreA > map.scoreB : map.scoreB > map.scoreA
        }).length
        return { wins, mapWins, totalMaps, points }
      })()
    : null
  const [expanded, setExpanded] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [host, setHost] = useState<HTMLDivElement | null>(null)

  useEffect(() => setMounted(true), [])

  // Fullscreen mode owns the page: lock scrolling and allow Esc to close.
  useEffect(() => {
    if (!expanded) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [expanded])

  const panel = (
    <div
      className={cn(
        'panel overflow-hidden',
        expanded &&
          'fixed inset-0 z-[100] flex flex-col border-cyan/20 bg-void shadow-[0_0_120px_rgba(34,211,238,0.18)]'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <GitBranch className="h-4 w-4 text-cyan" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-slate-300">
            bracket matrix
          </span>
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400 sm:inline">
            single elimination
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400 sm:inline">
            {expanded ? 'esc — свернуть' : 'scroll horizontally →'}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-pressed={expanded}
            aria-label={expanded ? 'Свернуть сетку' : 'Развернуть сетку на весь экран'}
            title={expanded ? 'Свернуть (Esc)' : 'Развернуть на весь экран'}
            className="inline-flex items-center gap-1.5 border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-300 transition-colors hover:border-cyan/40 hover:text-cyan"
          >
            {expanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {expanded ? 'свернуть' : 'на весь экран'}
            </span>
          </button>
        </div>
      </div>

      <div
        className={cn(
          'bracket-matrix relative overflow-hidden',
          expanded && 'min-h-0 flex-1'
        )}
      >
        <div
          aria-hidden
          className="bracket-lights pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="bracket-light bracket-light-cyan" />
          <span className="bracket-light bracket-light-magenta" />
          <span className="bracket-light bracket-light-lime" />
        </div>
        {gameName && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-0 flex items-end justify-end overflow-hidden p-6"
          >
            <span className="select-none whitespace-nowrap text-right font-display text-[clamp(3rem,10vw,8rem)] font-black uppercase leading-none tracking-[0.08em] text-cyan/[0.045]">
              {gameName}
            </span>
          </div>
        )}
        <div
          className={cn(
            'scrollbar-thin relative z-[1] h-full overflow-x-auto',
            expanded && 'overflow-y-auto'
          )}
        >
          <div
            className={cn(
              'flex min-w-max gap-3 px-4 pb-6 pt-4 sm:gap-5 sm:px-6',
              expanded && 'min-h-full py-6'
            )}
          >
            {tournament.rounds.map((round, roundIndex) => {
              const isFinal = roundIndex === tournament.rounds.length - 1
              return (
                <div
                  key={round.round}
                  className={cn(
                    'flex shrink-0 flex-col',
                    expanded
                      ? 'w-[280px] sm:w-[320px] lg:w-[360px]'
                      : 'w-[248px] sm:w-[276px]'
                  )}
                >
                  <div
                    className={cn(
                      'mb-3 flex h-[52px] items-end justify-between border-b pb-2',
                      isFinal ? 'border-magenta/25' : 'border-white/[0.08]'
                    )}
                  >
                    <div>
                      <div
                        className={cn(
                          'font-mono text-[11px] uppercase tracking-[0.22em]',
                          isFinal ? 'text-magenta/80' : 'text-cyan/75'
                        )}
                      >
                        round {String(round.round).padStart(2, '0')}
                      </div>
                      <div
                        className={cn(
                          'mt-0.5 font-display text-[11px] font-bold uppercase tracking-[0.12em]',
                          isFinal ? 'text-magenta-300' : 'text-slate-300'
                        )}
                      >
                        {round.label}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                      {round.matches.length} {round.matches.length === 1 ? 'match' : 'matches'}
                    </span>
                  </div>

                  <div
                    className={cn(
                      'flex flex-col justify-around gap-3 py-1',
                      expanded && 'flex-1 justify-around'
                    )}
                    style={{ minHeight: bracketHeight }}
                  >
                    {round.matches.map((match) => (
                      <MatchCard
                        key={match.id}
                        match={match}
                        isFinal={isFinal}
                        showConnector={!isFinal || Boolean(champion)}
                        onOpenTeam={onOpenTeam}
                        onOpenMatch={onOpenMatch}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
            {champion && (
              <div
                className={cn(
                  'flex shrink-0 flex-col',
                  expanded
                    ? 'w-[240px] sm:w-[270px] lg:w-[300px]'
                    : 'w-[220px] sm:w-[240px]'
                )}
              >
                <div className="mb-3 flex h-[52px] items-end justify-between border-b border-amber-300/25 pb-2">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/80">
                      champion
                    </div>
                    <div className="mt-0.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-amber-200">
                      победитель
                    </div>
                  </div>
                  <Crown className="h-4 w-4 text-amber-300" />
                </div>
                <div
                  className={cn(
                    'flex flex-col justify-center py-1',
                    expanded && 'flex-1'
                  )}
                  style={{ minHeight: bracketHeight }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenTeam(champion)}
                    title={`Открыть профиль команды ${champion.name}`}
                    className="relative w-full overflow-hidden border border-amber-300/35 bg-abyss/90 p-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan/60"
                    style={{
                      background: `radial-gradient(ellipse 90% 100% at 50% 0%, ${hexToRgba(champion.accentColor, 0.22)}, transparent 65%), var(--panel-strong)`
                    }}
                  >
                    <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/90">
                      <Trophy className="h-3 w-3" />
                      победитель турнира
                    </span>
                    <span className="mt-3 flex items-center gap-3">
                      <TeamLogo
                        name={champion.name}
                        tag={champion.tag}
                        logoUrl={champion.logoUrl}
                        accentColor={champion.accentColor}
                        className="h-12 w-12 rounded-[3px]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-sm font-black uppercase tracking-[0.06em] text-white">
                          {champion.name}
                        </span>
                        <span className="mt-0.5 block font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                          {champion.tag}
                        </span>
                      </span>
                    </span>
                    {championStats && (
                      <span className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-2.5">
                        <span className="block">
                          <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                            очки
                          </span>
                          <span className="mt-0.5 block font-display text-sm font-black tabular-nums text-amber-200">
                            +{championStats.points}
                          </span>
                        </span>
                        <span
                          className="block"
                          title="Победы на картах из всех сыгранных карт турнира"
                        >
                          <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                            победы / карты
                          </span>
                          <span className="mt-0.5 block font-display text-sm font-black tabular-nums text-white">
                            {championStats.mapWins} / {championStats.totalMaps}
                          </span>
                        </span>
                      </span>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )

  // Portal into <body> so the fullscreen panel escapes the page's stacking context.
  return (
    <div ref={setHost}>
      {mounted && expanded && host ? createPortal(panel, document.body) : panel}
    </div>
  )
}

function ChampionBanner({
  tournament,
  onOpenTeam
}: {
  tournament: TournamentData
  onOpenTeam: (team: TeamRef) => void
}) {
  if (!tournament.champion) return null
  const champion = tournament.champion
  return (
    <div
      className="relative mb-5 overflow-hidden border p-5 sm:p-6"
      style={{
        borderColor: hexToRgba(champion.accentColor, 0.45),
        background: `radial-gradient(ellipse 80% 120% at 85% 0%, ${hexToRgba(champion.accentColor, 0.18)}, transparent 60%), var(--panel-strong)`
      }}
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => onOpenTeam(champion)}
          title={`Открыть профиль команды ${champion.name}`}
          className="flex min-w-0 items-center gap-4 text-left transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan/60"
        >
          <div className="relative">
            <div
              className="absolute inset-0 m-auto h-20 w-20 rounded-full blur-2xl"
              style={{ backgroundColor: hexToRgba(champion.accentColor, 0.28) }}
            />
            <TeamLogo
              name={champion.name}
              tag={champion.tag}
              logoUrl={champion.logoUrl}
              accentColor={champion.accentColor}
              className="relative h-20 w-20 rounded-md sm:h-24 sm:w-24"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-2 border border-amber-300/30 bg-amber-300/[0.07] px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-amber-200">
              <Crown className="h-3 w-3" />
              champion
            </div>
            <h3 className="mt-2 font-display text-2xl font-black uppercase tracking-[0.06em] text-white sm:text-3xl">
              {champion.name}
            </h3>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
              Победитель турнира · {tournament.name}
            </p>
          </div>
        </button>
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          <Sparkles className="h-4 w-4 text-amber-300/90" />
          {tournament.finishedAt ? `final ${fmtDate(tournament.finishedAt, true)} MSK` : 'grand final'}
        </div>
      </div>
    </div>
  )
}

function ResultTeamName({
  team,
  active,
  onOpen
}: {
  team: TeamRef | null
  active: boolean
  onOpen: (team: TeamRef) => void
}) {
  if (!team) {
    return <span className="truncate font-display text-[11px] uppercase tracking-[0.08em] text-slate-400">—</span>
  }
  return (
    <button
      type="button"
      onClick={() => onOpen(team)}
      title={`Открыть профиль команды ${team.name}`}
      className={cn(
        'min-w-0 truncate font-display text-[11px] uppercase tracking-[0.08em] transition-colors hover:text-cyan focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan/60',
        active ? 'text-white' : 'text-slate-400'
      )}
    >
      {team.name}
    </button>
  )
}

function ResultsList({
  tournament,
  onOpenTeam
}: {
  tournament: TournamentData
  onOpenTeam: (team: TeamRef) => void
}) {
  const finished = tournament.rounds
    .flatMap((round) => round.matches.map((match) => ({ match, round })))
    .filter(({ match }) => match.status === 'FINISHED' && !match.isBye)
    .sort((a, b) => {
      const at = a.match.scheduledAt ? new Date(a.match.scheduledAt).getTime() : 0
      const bt = b.match.scheduledAt ? new Date(b.match.scheduledAt).getTime() : 0
      return bt - at
    })
    .slice(0, 6)

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-slate-300">
          результаты
        </span>
        <Trophy className="h-4 w-4 text-cyan/80" />
      </div>
      {finished.length ? (
        <div className="divide-y divide-white/[0.04]">
          {finished.map(({ match, round }) => (
            <div key={match.id} className="flex items-center gap-3 px-4 py-3">
              <span className="w-10 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                {round.shortLabel}
              </span>
              <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                <ResultTeamName
                  team={match.teamA}
                  active={match.winnerId === match.teamA?.id}
                  onOpen={onOpenTeam}
                />
                <span className="font-mono text-sm font-bold tabular-nums text-cyan">
                  {match.scoreA ?? 0}
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">:</span>
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="font-mono text-sm font-bold tabular-nums text-cyan">
                  {match.scoreB ?? 0}
                </span>
                <ResultTeamName
                  team={match.teamB}
                  active={match.winnerId === match.teamB?.id}
                  onOpen={onOpenTeam}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          Матчи ещё не завершены
        </div>
      )}
    </div>
  )
}

function IntelPanel({
  tournament,
  settings
}: {
  tournament: TournamentData
  settings: AppSettings
}) {
  const liveMatches = tournament.rounds
    .flatMap((round) => round.matches)
    .filter((match) => match.status === 'LIVE').length
  const finishedMatches = tournament.rounds
    .flatMap((round) => round.matches)
    .filter((match) => match.status === 'FINISHED' && !match.isBye).length
  const totalMatches = tournament.rounds
    .flatMap((round) => round.matches)
    .filter((match) => !match.isBye).length

  return (
    <div className="panel relative overflow-hidden p-5 sm:p-6">
      <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-cyan/[0.06] blur-3xl" />
      <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-slate-300">
        <Swords className="h-4 w-4 text-cyan" />
        tournament intel
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
        <div className="col-span-2">
          <Info label="Призовой фонд" value={tournament.prizePool || settings.prizePool} accent />
        </div>
        <Info label="Формат" value="Single elimination" />
        <Info label="Сетка" value={`${tournament.bracketSize} команд`} />
        <Info label="Матчей" value={`${finishedMatches} / ${totalMatches}`} />
        <Info label="Live" value={`${liveMatches} матча`} accent />
        <Info label="За победу" value={`+${tournament.winPoints} баллов`} />
        <Info label="Финал" value={tournament.finishedAt ? 'завершён' : 'впереди'} />
      </div>
      <div className="mt-5 border-t border-white/[0.06] pt-4">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          <CalendarDays className="h-3.5 w-3.5 text-cyan/80" />
          {settings.eventDates}
        </div>
        <div className="mt-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          <MapPin className="h-3.5 w-3.5 text-cyan/80" />
          {settings.venue}
        </div>
      </div>
    </div>
  )
}

function Info({
  label,
  value,
  accent
}: {
  label: string
  value: string
  accent?: boolean
}) {
  return (
    <div>
      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
        {label}
      </div>
      <div
        className={cn(
          'mt-1 font-display text-xs font-bold uppercase tracking-[0.06em]',
          accent ? 'text-cyan' : 'text-slate-200'
        )}
      >
        {value}
      </div>
    </div>
  )
}

function GameHeader({
  game,
  season
}: {
  game: ScopeSelection['game']
  season: ScopeSelection['season']
}) {
  if (!game) return null
  const accent = game.accentColor
  return (
    <div
      className="relative mb-5 overflow-hidden border p-4 sm:p-5"
      style={{
        borderColor: hexToRgba(accent, 0.3),
        background: `radial-gradient(ellipse 70% 140% at 0% 0%, ${hexToRgba(
          accent,
          0.14
        )}, transparent 60%), var(--panel)`
      }}
    >
      {isSafeImageUrl(game.coverUrl) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={game.coverUrl as string}
          alt=""
          className="cover-art pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
      )}
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center border bg-abyss/70"
            style={{ borderColor: hexToRgba(accent, 0.35) }}
          >
            {isSafeImageUrl(game.logoUrl) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={game.logoUrl as string}
                alt={game.name}
                className="h-full w-full object-contain p-1.5"
              />
            ) : (
              <Gamepad2 className="h-6 w-6" style={{ color: accent }} />
            )}
          </div>
          <div className="min-w-0">
            <div
              className="font-mono text-[11px] font-bold uppercase tracking-[0.22em]"
              style={{ color: accent }}
            >
              {game.shortName || game.slug} · дисциплина
            </div>
            <h2 className="mt-1 font-display text-xl font-black uppercase tracking-[0.04em] text-white sm:text-2xl">
              {game.name}
            </h2>
            {game.description && (
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
                {game.description}
              </p>
            )}
          </div>
        </div>

        {season && (
          <div className="shrink-0 border border-white/10 bg-white/[0.02] px-3 py-2">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
              сезон
            </div>
            <div className="mt-1 font-display text-sm font-bold uppercase tracking-[0.08em] text-slate-200">
              {season.name}
              {season.status === 'FINISHED' ? ' · архив' : ''}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function TournamentScreen({
  initialTournament,
  scope: initialScope,
  settings
}: {
  initialTournament: TournamentData | null
  scope: ScopeSelection
  settings: AppSettings
}) {
  const key = `/api/public/tournament?season=${
    initialScope.season?.id ?? ''
  }&game=${initialScope.game?.id ?? ''}`
  const { data } = useSWR<{ tournament: TournamentData | null; scope: ScopeSelection }>(
    key,
    fetcher,
    {
      fallbackData: { tournament: initialTournament, scope: initialScope },
      refreshInterval: 15000,
      revalidateOnFocus: true,
      keepPreviousData: true
    }
  )
  const tournament = data?.tournament ?? null
  const scope = initialScope
  const game = scope.game ?? tournament?.game ?? null
  const season = scope.season ?? tournament?.season ?? null
  const hasBracket = Boolean(tournament?.rounds.some((round) => round.matches.length))
  const [selectedTeam, setSelectedTeam] = useState<TeamRef | null>(null)
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const selectedMatch = selectedMatchId
    ? tournament?.rounds
        .flatMap((round) => round.matches)
        .find((match) => match.id === selectedMatchId) ?? null
    : null

  const profileKey = selectedTeam
    ? `/api/public/teams/${selectedTeam.id}?season=${
        scope.season?.id ?? ''
      }&game=${scope.game?.id ?? ''}`
    : null
  const {
    data: profile,
    isLoading: profileLoading
  } = useSWR<{ team: TeamStanding }>(profileKey, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: false
  })

  const openTeam = useCallback((team: TeamRef) => {
    setSelectedMatchId(null)
    setSelectedTeam(team)
  }, [])
  const closeTeam = useCallback(() => setSelectedTeam(null), [])
  const openMatch = useCallback((matchId: string) => setSelectedMatchId(matchId), [])
  const closeMatch = useCallback(() => setSelectedMatchId(null), [])

  return (
    <div className="container-wide relative z-10 pb-10 pt-8 sm:pt-10">
      <section>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-magenta" />
                playoff grid // road to the final
              </span>
              <LiveBadge />
            </div>
            <h1 className="mt-4 font-display text-[clamp(2.2rem,5.6vw,4.4rem)] font-black uppercase leading-[0.95]">
              <span className="bg-gradient-to-r from-white via-cyan-100 to-magenta-300 bg-clip-text text-transparent">
                Tournament Grid
              </span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm uppercase tracking-[0.14em] text-slate-400 sm:text-base">
              {tournament?.subtitle ||
                (game
                  ? `${game.name} · ${season?.name ?? 'плей-офф'}`
                  : 'Плей-офф · путь команд до гранд-финала')}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 border border-white/10 bg-white/[0.025] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                <GitBranch className="h-3.5 w-3.5 text-cyan/90" />
                {tournament ? `${tournament.bracketSize} teams · single elimination` : 'сетка не сформирована'}
              </span>
              <span className="inline-flex items-center gap-2 border border-white/10 bg-white/[0.025] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                <Zap className="h-3.5 w-3.5 text-lime/90" />+{tournament?.winPoints ?? 0} pts / win
              </span>
              {tournament?.prizePool && (
                <span className="inline-flex items-center gap-2 border border-cyan/20 bg-cyan/[0.05] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/90">
                  <Trophy className="h-3.5 w-3.5" />
                  prize pool {tournament.prizePool}
                </span>
              )}
              {tournament && (
                <span
                  className={cn(
                    'inline-flex items-center gap-2 border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em]',
                    tournament.status === 'LIVE'
                      ? 'border-cyan/30 bg-cyan/[0.06] text-cyan'
                      : tournament.status === 'FINISHED'
                        ? 'border-lime/30 bg-lime/[0.06] text-lime'
                        : 'border-white/10 bg-white/[0.03] text-slate-400'
                  )}
                >
                  <Radio className="h-3.5 w-3.5" />
                  {tournament.status === 'LIVE'
                    ? 'tournament live'
                    : tournament.status === 'FINISHED'
                      ? 'completed'
                      : 'draft'}
                </span>
              )}
            </div>

            <ScopeSwitcher scope={scope} basePath="/tournament" className="mt-4" />
          </div>

          <div className="grid w-full grid-cols-2 gap-2.5 sm:max-w-md">
            <div className="border border-white/[0.08] bg-panel/50 px-4 py-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                champion
              </div>
              <div className="mt-1 truncate font-display text-sm font-bold uppercase tracking-[0.08em] text-slate-200">
                {tournament?.champion?.name || 'TBD'}
              </div>
            </div>
            <div className="border border-white/[0.08] bg-panel/50 px-4 py-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                status
              </div>
              <div className="mt-1 font-display text-sm font-bold uppercase tracking-[0.08em] text-cyan">
                {tournament?.status === 'FINISHED'
                  ? 'FINISHED'
                  : tournament?.status === 'LIVE'
                    ? 'LIVE NOW'
                    : tournament
                      ? 'DRAFT'
                      : '—'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="divider-gradient my-8" />

      <GameHeader game={game} season={season} />

      {tournament && <ChampionBanner tournament={tournament} onOpenTeam={openTeam} />}

      {tournament && hasBracket ? (
        <>
          <Bracket
            tournament={tournament}
            gameName={game?.name ?? null}
            onOpenTeam={openTeam}
            onOpenMatch={openMatch}
          />
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <ResultsList tournament={tournament} onOpenTeam={openTeam} />
            <IntelPanel tournament={tournament} settings={settings} />
          </div>
        </>
      ) : (
        <div className="panel flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <GitBranch className="h-10 w-10 text-cyan/70" />
          <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-slate-200">
            Сетка ещё не сформирована
          </p>
          <p className="mx-auto max-w-md text-sm text-slate-400">
            Пары плей-офф ещё не объявлены — матчи и движение команд до финала появятся
            здесь автоматически.
          </p>
        </div>
      )}

      <MatchStatsModal
        tournament={tournament}
        match={selectedMatch}
        onClose={closeMatch}
        onOpenTeam={openTeam}
      />

      <TeamProfileModal
        team={selectedTeam ? profile?.team ?? null : null}
        preview={selectedTeam}
        loading={Boolean(selectedTeam) && profileLoading}
        onClose={closeTeam}
      />
    </div>
  )
}
