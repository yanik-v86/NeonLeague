'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { ArrowUpRight, Search, Trophy, Users } from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { PlayerAvatar } from '@/components/player-avatar'
import { TeamLogo } from '@/components/team-logo'
import { TeamProfileModal } from '@/components/team-profile-modal'
import type { LeaderboardData, TeamStanding } from '@/lib/types'
import { hexToRgba, isSafeImageUrl } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((response) => response.json())

function TeamCard({
  team,
  index,
  onOpen
}: {
  team: TeamStanding
  index: number
  onOpen: (team: TeamStanding) => void
}) {
  const accent = team.accentColor
  return (
    <article
      id={team.id}
      className="group relative scroll-mt-28 overflow-hidden border border-white/[0.08] bg-panel/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-neon"
      style={{ boxShadow: `inset 0 0 0 1px transparent` }}
    >
      <button
        type="button"
        onClick={() => onOpen(team)}
        className="absolute inset-0 z-20"
        aria-label={`Открыть профиль команды ${team.name}`}
      />
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(ellipse 80% 60% at 50% 100%, ${hexToRgba(accent, 0.12)}, transparent 70%)`
        }}
      />
      <div className="relative h-40 overflow-hidden bg-abyss sm:h-44">
        {isSafeImageUrl(team.coverUrl) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={team.coverUrl as string}
            alt={`${team.name} cover`}
            className="cover-art h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-100"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span
              className="font-display text-7xl font-black opacity-10"
              style={{ color: accent }}
            >
              {team.tag}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/30 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-px" style={{ backgroundColor: hexToRgba(accent, 0.7) }} />
        <div className="absolute left-4 top-3 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
          unit {String(index + 1).padStart(2, '0')}
        </div>
        <div className="absolute right-3 top-3 flex items-center gap-1.5 border border-white/10 bg-void/60 px-2 py-1 backdrop-blur">
          <Trophy className="h-3 w-3" style={{ color: accent }} />
          <span className="font-mono text-[11px] font-bold tabular-nums text-white">
            #{team.rank}
          </span>
        </div>
      </div>

      <div className="relative z-10 px-4 pb-4">
        <div className="flex items-end justify-between">
          <TeamLogo
            name={team.name}
            tag={team.tag}
            logoUrl={team.logoUrl}
            accentColor={accent}
            className="-mt-8 h-16 w-16 rounded-md bg-panel"
          />
          <div className="pb-1 text-right">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
              points
            </div>
            <div
              className="font-display text-xl font-black leading-none tabular-nums"
              style={{ color: accent }}
            >
              <AnimatedNumber value={team.total} />
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-white">
              {team.name}
            </h3>
            <span
              className="border px-1.5 py-0.5 font-mono text-[11px] font-bold"
              style={{
                color: accent,
                borderColor: hexToRgba(accent, 0.3),
                backgroundColor: hexToRgba(accent, 0.06)
              }}
            >
              {team.tag}
            </span>
            {team.games.map((game) => (
              <span
                key={game.id}
                title={game.name}
                className="border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase"
                style={{
                  color: game.accentColor,
                  borderColor: hexToRgba(game.accentColor, 0.3),
                  backgroundColor: hexToRgba(game.accentColor, 0.06)
                }}
              >
                {game.shortName || game.name}
              </span>
            ))}
          </div>
          <p className="mt-1 font-sans text-sm italic leading-snug text-slate-400">
            «{team.motto || 'Без девиза'}»
          </p>
          <p className="mt-2 line-clamp-2 text-sm leading-snug text-slate-400">
            {team.description || 'Описание команды пока не добавлено.'}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {team.players.slice(0, 4).map((player) => (
                <PlayerAvatar
                  key={player.id}
                  name={player.nickname}
                  photoUrl={player.photoUrl}
                  accentColor={accent}
                  className="h-7 w-7 border-2 border-panel"
                />
              ))}
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              {team.playerCount} players
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/90 transition group-hover:text-cyan">
            profile
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </article>
  )
}

export function TeamsGrid({ initialData }: { initialData: LeaderboardData }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<TeamStanding | null>(null)
  const { data = initialData } = useSWR<LeaderboardData>(
    '/api/public/leaderboard?all=1',
    fetcher,
    {
      fallbackData: initialData,
      refreshInterval: 20000,
      revalidateOnFocus: true,
      keepPreviousData: true
    }
  )

  const teams = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return data.teams
    return data.teams.filter((team) => {
      const haystack = [
        team.name,
        team.tag,
        team.city,
        team.motto,
        team.captain,
        ...team.players.map((player) => player.nickname)
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [data.teams, query])

  return (
    <div className="container-wide relative z-10 pb-10 pt-8 sm:pt-10">
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="eyebrow inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-cyan" />
            team archive // {data.scope.season?.name.toLowerCase() ?? 'сезон'}
          </div>
          <h1 className="mt-4 font-display text-[clamp(2.2rem,5.6vw,4.4rem)] font-black uppercase leading-[0.95]">
            <span className="bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
              Команды лиги
            </span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm uppercase tracking-[0.14em] text-slate-400 sm:text-base">
            {data.stats.teams} составов · {data.stats.players} игроков · живые профили
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск команды или игрока…"
            className="input pl-10"
            aria-label="Поиск команды"
          />
        </div>
      </section>

      <div className="divider-gradient my-8" />

      {teams.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {teams.map((team, index) => (
            <TeamCard key={team.id} team={team} index={index} onOpen={setSelected} />
          ))}
        </div>
      ) : (
        <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
          <Users className="h-8 w-8 text-cyan/70" />
          <p className="font-display text-sm uppercase tracking-[0.16em] text-slate-300">
            {query ? 'Ничего не найдено' : 'Составы ещё не объявлены'}
          </p>
          <p className="max-w-md text-sm text-slate-400">
            {query
              ? 'Попробуйте изменить поисковый запрос.'
              : 'Список участников появится, как только команды будут объявлены.'}
          </p>
        </div>
      )}

      <TeamProfileModal team={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
