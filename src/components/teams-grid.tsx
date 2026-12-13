'use client'

import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import {
  ArrowUpRight,
  MapPin,
  Search,
  Shield,
  Sparkles,
  Trophy,
  Users,
  X
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { PlayerAvatar } from '@/components/player-avatar'
import { TeamLogo } from '@/components/team-logo'
import type { LeaderboardData, TeamStanding } from '@/lib/types'
import { cn, fmtSigned, hexToRgba, isSafeImageUrl } from '@/lib/utils'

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

function TeamModal({
  team,
  onClose
}: {
  team: TeamStanding | null
  onClose: () => void
}) {
  useEffect(() => {
    if (!team) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [team, onClose])

  if (!team) return null
  const accent = team.accentColor

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-void/85 p-0 backdrop-blur-md sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Профиль команды ${team.name}`}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-white/10 bg-abyss shadow-[0_0_80px_rgba(34,211,238,0.08)] scrollbar-thin sm:max-h-[88vh]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center border border-white/15 bg-void/70 text-slate-400 backdrop-blur transition hover:border-cyan/50 hover:text-cyan"
          aria-label="Закрыть"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative h-48 overflow-hidden sm:h-60">
          {isSafeImageUrl(team.coverUrl) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={team.coverUrl as string}
              alt=""
              className="cover-art h-full w-full object-cover opacity-85"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{ background: `linear-gradient(135deg, ${hexToRgba(accent, 0.25)}, var(--cover-fallback))` }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/40 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-px" style={{ backgroundColor: accent }} />
        </div>

        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex items-end gap-4 sm:-mt-16">
            <TeamLogo
              name={team.name}
              tag={team.tag}
              logoUrl={team.logoUrl}
              accentColor={accent}
              className="h-24 w-24 rounded-md bg-abyss sm:h-28 sm:w-28"
            />
            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="border px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em]"
                  style={{
                    color: accent,
                    borderColor: hexToRgba(accent, 0.35),
                    backgroundColor: hexToRgba(accent, 0.08)
                  }}
                >
                  {team.tag}
                </span>
                {team.city && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                    <MapPin className="h-3 w-3" />
                    {team.city}
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-[0.05em] text-white sm:text-3xl">
                {team.name}
              </h2>
            </div>
          </div>

          <p className="mt-4 font-sans text-base italic text-cyan/80">
            «{team.motto || 'Без девиза'}»
          </p>
          {team.games.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {team.games.map((game) => (
                <span
                  key={game.id}
                  className="border px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em]"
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
          )}
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            {team.description || 'Описание команды пока не добавлено.'}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <ModalStat label="Ранг" value={`#${team.rank}`} accent={accent} icon={<Trophy className="h-3.5 w-3.5" />} />
            <ModalStat label="Баллы" value={<AnimatedNumber value={team.total} />} accent={accent} icon={<Sparkles className="h-3.5 w-3.5" />} />
            <ModalStat label="Игроки" value={String(team.playerCount)} icon={<Users className="h-3.5 w-3.5" />} />
            <ModalStat
              label="24 часа"
              value={fmtSigned(team.gain)}
              icon={<ArrowUpRight className="h-3.5 w-3.5" />}
            />
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-center gap-2">
              <Shield className="h-4 w-4 text-cyan/90" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
                roster
              </span>
              {team.captain && (
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                  captain {team.captain}
                </span>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {team.players.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center gap-3 border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
                >
                  <PlayerAvatar
                    name={player.nickname}
                    photoUrl={player.photoUrl}
                    accentColor={accent}
                    className="h-9 w-9"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-[12px] font-bold uppercase tracking-[0.08em] text-slate-200">
                      {player.nickname}
                    </div>
                    <div className="truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                      {[player.role, player.fullName].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold tabular-nums text-slate-300">
                    {player.points}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ModalStat({
  label,
  value,
  icon,
  accent
}: {
  label: string
  value: React.ReactNode
  icon: React.ReactNode
  accent?: string
}) {
  return (
    <div className="border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
        {label}
        <span style={{ color: accent ? hexToRgba(accent, 0.7) : undefined }}>{icon}</span>
      </div>
      <div
        className="mt-1 font-display text-lg font-black tabular-nums text-white"
        style={{ color: accent }}
      >
        {value}
      </div>
    </div>
  )
}

export function TeamsGrid({ initialData }: { initialData: LeaderboardData }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<TeamStanding | null>(null)
  const { data = initialData } = useSWR<LeaderboardData>(
    '/api/public/leaderboard',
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
            {query ? 'Ничего не найдено' : 'Команды ещё не добавлены'}
          </p>
          <p className="max-w-md text-sm text-slate-400">
            {query
              ? 'Попробуйте изменить поисковый запрос.'
              : 'Создайте первую команду в панели администратора.'}
          </p>
        </div>
      )}

      <TeamModal team={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
