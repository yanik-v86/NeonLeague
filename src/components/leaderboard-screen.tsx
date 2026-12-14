'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type TransitionEvent } from 'react'
import useSWR from 'swr'
import {
  CalendarDays,
  Crown,
  MapPin,
  Radio,
  ShieldCheck,
  Swords,
  Trophy,
  UserRound,
  Users,
  Zap
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { LiveBadge, useRealtime } from '@/components/realtime-provider'
import { PlayerAvatar } from '@/components/player-avatar'
import { ScopeSwitcher } from '@/components/scope-switcher'
import { TeamLogo } from '@/components/team-logo'
import type { AppSettings } from '@/lib/settings'
import type {
  LeaderboardData,
  PlayerStanding,
  PointEventView,
  TeamStanding
} from '@/lib/types'
import { cn, fmtDate, fmtNumber, fmtSigned, hexToRgba } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((response) => response.json())

type Tab = 'teams' | 'players'

// Slider timing: the strip runs almost back-to-back for the first half second
// in a real blur of cards, then the pause and the slide itself ease into the
// regular cadence along a quadratic curve, so the braking starts gently right
// after the fast phase.
const PODIUM_ROTATE_MS = 3000
const PODIUM_SLIDE_MS = 650
const PODIUM_FAST_SLIDE_MS = 90
const PODIUM_FAST_PAUSE_MS = 0
const PODIUM_FAST_HOLD_MS = 500
const PODIUM_BRAKE_MS = 5000

function podiumPace(elapsed: number) {
  const u = Math.min(Math.max((elapsed - PODIUM_FAST_HOLD_MS) / PODIUM_BRAKE_MS, 0), 1)
  const progress = u * u
  return {
    pause: Math.round(PODIUM_FAST_PAUSE_MS + (PODIUM_ROTATE_MS - PODIUM_FAST_PAUSE_MS) * progress),
    duration: Math.round(
      PODIUM_FAST_SLIDE_MS + (PODIUM_SLIDE_MS - PODIUM_FAST_SLIDE_MS) * progress
    )
  }
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items]
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[next[index], next[swap]] = [next[swap], next[index]]
  }
  return next
}

type SliderState = {
  visible: string[]
  queue: string[]
}

type PodiumSlider<T> = {
  slides: T[]
  offset: number
  count: number
  instant: boolean
  duration: number
  onTransitionEnd: (event: TransitionEvent<HTMLDivElement>) => void
}

// One card visible on small screens, three on desktop. The track keeps a copy
// of the next card just outside the viewport so the whole strip can glide by.
function usePodiumCount() {
  const [count, setCount] = useState(3)

  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)')
    const apply = () => setCount(query.matches ? 3 : 1)
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])

  return count
}

// While no points have been awarded yet the podium is a real carousel: the
// whole strip shifts right-to-left by exactly one card, then loops seamlessly.
function usePodiumSlider<T extends { id: string }>(
  items: T[],
  enabled: boolean
): PodiumSlider<T> {
  const count = usePodiumCount()
  const signature = items.map((item) => item.id).join('|')
  const [state, setState] = useState<SliderState>(() => ({
    visible: items.slice(0, 3).map((item) => item.id),
    queue: items.slice(3).map((item) => item.id)
  }))
  const [offset, setOffset] = useState(0)
  const [instant, setInstant] = useState(true)
  const [duration, setDuration] = useState(PODIUM_SLIDE_MS)
  const introAt = useRef(0)

  const commit = () => {
    setState((current) => {
      if (!current.visible.length || !current.queue.length) return current
      const incoming = current.queue[0]
      const outgoing = current.visible[0]
      return {
        visible: [...current.visible.slice(1), incoming],
        queue: [...current.queue.slice(1), outgoing]
      }
    })
    setInstant(true)
    setOffset(0)
    // Re-enable the transition only after the silent rewind has been painted.
    requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)))
  }

  useEffect(() => {
    if (!enabled) return
    const shuffled = shuffle(items.map((item) => item.id))
    setState({
      visible: shuffled.slice(0, count),
      queue: shuffled.slice(count)
    })
    introAt.current = performance.now()
    setDuration(PODIUM_FAST_SLIDE_MS)
    setInstant(true)
    setOffset(0)
    const frame = requestAnimationFrame(() => setInstant(false))
    return () => cancelAnimationFrame(frame)
    // `signature` captures the roster; `items` identity changes on every poll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, signature, count])

  useEffect(() => {
    // Wait for the silent rewind to be painted before pacing the next slide,
    // so even a near-zero pause can never race the transition re-enable.
    if (!enabled || instant || offset !== 0 || !state.visible.length || !state.queue.length) return
    const pace = podiumPace(performance.now() - introAt.current)
    setDuration(pace.duration)
    const timer = window.setTimeout(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) commit()
      else setOffset(1)
    }, pace.pause)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, instant, offset, state])

  // Safety net in case `transitionend` never arrives (hidden tab, etc.).
  useEffect(() => {
    if (offset !== 1) return
    const timer = window.setTimeout(commit, duration + 250)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, duration])

  const byId = new Map(items.map((item) => [item.id, item]))
  const ids = state.queue.length ? [...state.visible, state.queue[0]] : state.visible
  const slides = ids.map((id) => byId.get(id)).filter((item): item is T => Boolean(item))

  return {
    slides,
    offset: enabled ? offset : 0,
    count,
    instant: enabled && instant,
    duration,
    onTransitionEnd: (event) => {
      if (event.target !== event.currentTarget || event.propertyName !== 'transform') return
      if (offset === 1) commit()
    }
  }
}

function PodiumCard({
  rank,
  title,
  subtitle,
  meta,
  points,
  gain,
  accent,
  image,
  href,
  featured,
  badge,
  uniform
}: {
  rank: number
  title: string
  subtitle: string | null
  meta: ReactNode
  points: number
  gain: number
  accent: string
  image: ReactNode
  href?: string
  featured?: boolean
  badge?: string
  uniform?: boolean
}) {
  const content = (
    <div
      className={cn(
        'group relative flex h-full flex-col overflow-hidden border bg-gradient-to-b from-white/[0.04] to-transparent p-5 transition-all duration-300 hover:-translate-y-1 sm:p-6',
        !uniform && (featured ? 'md:py-8' : 'md:mt-8')
      )}
      style={
        {
          borderColor: hexToRgba(accent, featured ? 0.5 : 0.22),
          boxShadow: featured
            ? `0 0 60px ${hexToRgba(accent, 0.14)}, inset 0 0 40px ${hexToRgba(accent, 0.04)}`
            : undefined
        } as CSSProperties
      }
    >
      <div
        className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full blur-3xl"
        style={{ backgroundColor: hexToRgba(accent, featured ? 0.32 : 0.14) }}
      />
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <div className="relative flex items-start justify-between">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.22em]',
            featured ? 'text-amber-200' : 'text-slate-400'
          )}
          style={{
            borderColor: featured ? 'rgba(251,191,36,0.35)' : 'rgba(148,163,184,0.18)',
            backgroundColor: featured ? 'rgba(251,191,36,0.08)' : 'rgba(148,163,184,0.04)'
          }}
        >
          {featured ? <Crown className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
          {badge ?? (featured ? 'CHAMPION' : `RANK ${String(rank).padStart(2, '0')}`)}
        </span>
        {!uniform && (
          <span
            className="font-display text-4xl font-black leading-none opacity-15"
            style={{ color: accent }}
          >
            {String(rank).padStart(2, '0')}
          </span>
        )}
      </div>

      <div className="relative mt-5 flex justify-center">
        <div
          className="absolute inset-0 m-auto h-24 w-24 rounded-full blur-2xl"
          style={{ backgroundColor: hexToRgba(accent, 0.18) }}
        />
        {image}
      </div>

      <div className="relative mt-4 text-center">
        <h3 className="font-display text-base font-bold uppercase tracking-[0.08em] text-white sm:text-lg">
          {title}
        </h3>
        {uniform ? (
          <p className="mx-auto mt-1 min-h-[2.5rem] max-w-[26ch] font-sans text-sm leading-snug text-slate-400 line-clamp-2">
            {subtitle || '\u00A0'}
          </p>
        ) : subtitle ? (
          <p className="mx-auto mt-1 max-w-[26ch] font-sans text-sm leading-snug text-slate-400 line-clamp-2">
            {subtitle}
          </p>
        ) : null}
        <div className="mt-3 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          {meta}
        </div>
      </div>

      <div className="relative mt-auto flex items-end justify-between gap-3 border-t border-white/[0.06] pt-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-slate-400">
            points
          </div>
          <div
            className="mt-0.5 font-display text-3xl font-black leading-none tabular-nums"
            style={{ color: accent }}
          >
            <AnimatedNumber value={points} />
          </div>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1 border px-2 py-1 font-mono text-[11px] font-bold tabular-nums',
            gain >= 0
              ? 'border-cyan/25 bg-cyan/[0.06] text-cyan'
              : 'border-rose-400/25 bg-rose-400/[0.06] text-rose-300'
          )}
          title="Прирост за 24 часа"
        >
          <Zap className="h-3 w-3" />
          {fmtSigned(gain)}
        </span>
      </div>
    </div>
  )

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    )
  }
  return content
}

function TeamPodiumCard({
  team,
  rank,
  featured,
  uniform,
  badge
}: {
  team: TeamStanding
  rank: number
  featured: boolean
  uniform?: boolean
  badge?: string
}) {
  return (
    <PodiumCard
      rank={rank}
      badge={badge}
      title={team.name}
      subtitle={team.motto}
      accent={team.accentColor}
      points={team.total}
      gain={team.gain}
      featured={featured}
      uniform={uniform}
      href={`/teams#${team.id}`}
      image={
        <TeamLogo
          name={team.name}
          tag={team.tag}
          logoUrl={team.logoUrl}
          accentColor={team.accentColor}
          className="relative h-24 w-24 rounded-md sm:h-28 sm:w-28"
        />
      }
      meta={
        <>
          <span className="text-cyan/80">{team.tag}</span>
          <span className="h-3 w-px bg-white/10" />
          <span>{team.playerCount} игрока</span>
          {team.city && (
            <>
              <span className="h-3 w-px bg-white/10" />
              <span className="normal-case tracking-normal text-slate-400">{team.city}</span>
            </>
          )}
        </>
      }
    />
  )
}

function TeamPodium({ teams, slider }: { teams: TeamStanding[]; slider?: boolean }) {
  const carousel = usePodiumSlider(teams, Boolean(slider))
  if (!teams.length) return null

  if (!slider) {
    return (
      <div className="grid gap-4 md:grid-cols-3 md:items-end">
        {teams.slice(0, 3).map((team, index) => (
          <div
            key={team.id}
            className={cn(
              index === 0 && 'order-1 md:order-2',
              index === 1 && 'order-2 md:order-1',
              index === 2 && 'order-3 md:order-3'
            )}
          >
            <TeamPodiumCard team={team} rank={team.rank} featured={index === 0} />
          </div>
        ))}
      </div>
    )
  }

  const center = Math.floor(carousel.count / 2)

  return (
    <div className="relative overflow-hidden py-6">
      <div
        className={cn(
          'podium-track',
          carousel.offset === 1 && 'podium-track--next',
          carousel.instant && 'podium-track-instant'
        )}
        style={{ '--podium-duration': `${carousel.duration}ms` } as CSSProperties}
        onTransitionEnd={carousel.onTransitionEnd}
      >
        {carousel.slides.map((team, index) => {
          const slot = index - carousel.offset
          const featured = slot === center
          const rank = ((slot % carousel.count) + carousel.count) % carousel.count + 1
          return (
            <div
              key={team.id}
              className={cn('podium-slide', featured && 'podium-slide--center')}
            >
              <TeamPodiumCard
                team={team}
                rank={rank}
                featured={featured}
                uniform
                badge="PICK"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PlayerPodiumCard({
  player,
  rank,
  featured,
  uniform,
  badge
}: {
  player: PlayerStanding
  rank: number
  featured: boolean
  uniform?: boolean
  badge?: string
}) {
  const accent = player.team?.accentColor || '#22d3ee'
  return (
    <PodiumCard
      rank={rank}
      badge={badge}
      title={player.nickname}
      subtitle={player.fullName}
      accent={accent}
      points={player.total}
      gain={player.gain}
      featured={featured}
      uniform={uniform}
      image={
        <PlayerAvatar
          name={player.nickname}
          photoUrl={player.photoUrl}
          accentColor={player.team?.accentColor}
          className="relative h-24 w-24 sm:h-28 sm:w-28"
        />
      }
      meta={
        <>
          {player.team ? (
            <>
              <span className="text-cyan/80">{player.team.tag}</span>
              <span className="h-3 w-px bg-white/10" />
            </>
          ) : (
            <>
              <span>FREE AGENT</span>
              <span className="h-3 w-px bg-white/10" />
            </>
          )}
          <span className="normal-case tracking-normal text-slate-400">
            {player.role || 'Игрок'}
          </span>
        </>
      }
    />
  )
}

function PlayerPodium({ players, slider }: { players: PlayerStanding[]; slider?: boolean }) {
  const carousel = usePodiumSlider(players, Boolean(slider))
  if (!players.length) return null

  if (!slider) {
    return (
      <div className="grid gap-4 md:grid-cols-3 md:items-end">
        {players.slice(0, 3).map((player, index) => (
          <div
            key={player.id}
            className={cn(
              index === 0 && 'order-1 md:order-2',
              index === 1 && 'order-2 md:order-1',
              index === 2 && 'order-3 md:order-3'
            )}
          >
            <PlayerPodiumCard player={player} rank={player.rank} featured={index === 0} />
          </div>
        ))}
      </div>
    )
  }

  const center = Math.floor(carousel.count / 2)

  return (
    <div className="relative overflow-hidden py-6">
      <div
        className={cn(
          'podium-track',
          carousel.offset === 1 && 'podium-track--next',
          carousel.instant && 'podium-track-instant'
        )}
        style={{ '--podium-duration': `${carousel.duration}ms` } as CSSProperties}
        onTransitionEnd={carousel.onTransitionEnd}
      >
        {carousel.slides.map((player, index) => {
          const slot = index - carousel.offset
          const featured = slot === center
          const rank = ((slot % carousel.count) + carousel.count) % carousel.count + 1
          return (
            <div
              key={player.id}
              className={cn('podium-slide', featured && 'podium-slide--center')}
            >
              <PlayerPodiumCard
                player={player}
                rank={rank}
                featured={featured}
                uniform
                badge="PICK"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TeamRow({ team, topScore }: { team: TeamStanding; topScore: number }) {
  const width = Math.max(4, Math.round((team.total / Math.max(topScore, 1)) * 100))
  return (
    <Link
      href={`/teams#${team.id}`}
      className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-white/[0.04] px-3 py-3 transition-colors hover:bg-white/[0.025] sm:px-5 md:grid-cols-[52px_minmax(0,1fr)_minmax(110px,190px)_120px]"
    >
      <div className="font-mono text-lg font-bold tabular-nums text-slate-400 group-hover:text-cyan">
        {String(team.rank).padStart(2, '0')}
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <TeamLogo
          name={team.name}
          tag={team.tag}
          logoUrl={team.logoUrl}
          accentColor={team.accentColor}
          className="h-10 w-10 rounded-sm sm:h-11 sm:w-11"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-display text-[12px] font-bold uppercase tracking-[0.1em] text-slate-100 sm:text-xs">
              {team.name}
            </span>
            <span
              className="hidden border px-1.5 py-0.5 font-mono text-[11px] font-bold sm:inline"
              style={{
                color: team.accentColor,
                borderColor: hexToRgba(team.accentColor, 0.28),
                backgroundColor: hexToRgba(team.accentColor, 0.06)
              }}
            >
              {team.tag}
            </span>
          </div>
          <div className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
            {team.motto || team.city || `${team.playerCount} игрока`}
          </div>
        </div>
      </div>
      <div className="hidden items-center gap-3 md:flex">
        <div className="h-1.5 flex-1 overflow-hidden bg-white/[0.05]">
          <div
            className="h-full origin-left animate-bar"
            style={{
              width: `${width}%`,
              background: `linear-gradient(90deg, ${hexToRgba(team.accentColor, 0.35)}, ${team.accentColor})`,
              boxShadow: `0 0 12px ${hexToRgba(team.accentColor, 0.5)}`
            }}
          />
        </div>
        <span className="w-10 text-right font-mono text-[11px] tabular-nums text-slate-400">
          {width}%
        </span>
      </div>
      <div className="flex items-center justify-end gap-2.5">
        <span
          className={cn(
            'hidden font-mono text-[11px] font-bold tabular-nums sm:inline',
            team.gain >= 0 ? 'text-cyan/90' : 'text-rose-300/80'
          )}
          title="Прирост за 24 часа"
        >
          {fmtSigned(team.gain)}
        </span>
        <span className="font-display text-xl font-black tabular-nums text-white sm:text-2xl">
          <AnimatedNumber value={team.total} />
        </span>
      </div>
    </Link>
  )
}

function PlayerRow({ player, topScore }: { player: PlayerStanding; topScore: number }) {
  const accent = player.team?.accentColor || '#22d3ee'
  const width = Math.max(4, Math.round((player.total / Math.max(topScore, 1)) * 100))
  return (
    <div className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-white/[0.04] px-3 py-3 transition-colors hover:bg-white/[0.025] sm:px-5 md:grid-cols-[52px_minmax(0,1fr)_minmax(110px,190px)_120px]">
      <div className="font-mono text-lg font-bold tabular-nums text-slate-400 group-hover:text-cyan">
        {String(player.rank).padStart(2, '0')}
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <PlayerAvatar
          name={player.nickname}
          photoUrl={player.photoUrl}
          accentColor={accent}
          className="h-10 w-10 sm:h-11 sm:w-11"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-display text-xs font-bold uppercase tracking-[0.08em] text-slate-100">
              {player.nickname}
            </span>
            {player.team && (
              <span
                className="hidden border px-1.5 py-0.5 font-mono text-[11px] font-bold sm:inline"
                style={{
                  color: accent,
                  borderColor: hexToRgba(accent, 0.28),
                  backgroundColor: hexToRgba(accent, 0.06)
                }}
              >
                {player.team.tag}
              </span>
            )}
          </div>
          <div className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
            {[player.role, player.fullName].filter(Boolean).join(' · ') || 'Игрок'}
          </div>
        </div>
      </div>
      <div className="hidden items-center gap-3 md:flex">
        <div className="h-1.5 flex-1 overflow-hidden bg-white/[0.05]">
          <div
            className="h-full origin-left animate-bar"
            style={{
              width: `${width}%`,
              background: `linear-gradient(90deg, ${hexToRgba(accent, 0.35)}, ${accent})`,
              boxShadow: `0 0 12px ${hexToRgba(accent, 0.5)}`
            }}
          />
        </div>
        <span className="w-10 text-right font-mono text-[11px] tabular-nums text-slate-400">
          {width}%
        </span>
      </div>
      <div className="flex items-center justify-end gap-2.5">
        <span
          className={cn(
            'hidden font-mono text-[11px] font-bold tabular-nums sm:inline',
            player.gain >= 0 ? 'text-cyan/90' : 'text-rose-300/80'
          )}
          title="Прирост за 24 часа"
        >
          {fmtSigned(player.gain)}
        </span>
        <span className="font-display text-xl font-black tabular-nums text-white sm:text-2xl">
          <AnimatedNumber value={player.total} />
        </span>
      </div>
    </div>
  )
}

function LiveFeed({ events }: { events: PointEventView[] }) {
  if (!events.length) {
    return (
      <div className="panel flex items-center gap-3 px-5 py-4 text-sm text-slate-400">
        <Radio className="h-4 w-4 text-cyan/80" />
        Пока нет начислений — лента оживёт, как только будут объявлены первые результаты.
      </div>
    )
  }

  const items = [...events.slice(0, 8), ...events.slice(0, 8)]

  return (
    <section className="panel relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <LiveBadge />
          <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-slate-400">
            live feed // начисления
          </span>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
          hover to pause
        </span>
      </div>
      <div className="relative overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,black_4%,black_96%,transparent)]">
        <div className="flex w-max animate-ticker gap-2.5 pl-4 hover:[animation-play-state:paused]">
          {items.map((event, index) => {
            const positive = event.amount > 0
            const accent = event.team?.accentColor || (positive ? '#22d3ee' : '#fb7185')
            const target = event.player?.nickname || event.team?.name || 'LEAGUE'
            return (
              <div
                key={`${event.id}-${index}`}
                className="flex shrink-0 items-center gap-3 border border-white/[0.07] bg-white/[0.02] px-3 py-2"
              >
                <span
                  className={cn(
                    'font-mono text-[12px] font-bold tabular-nums',
                    positive ? 'text-cyan' : 'text-rose-300'
                  )}
                >
                  {fmtSigned(event.amount)}
                </span>
                <span className="h-3 w-px bg-white/10" />
                <span
                  className="max-w-[190px] truncate font-display text-[11px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: accent }}
                >
                  {target}
                </span>
                {event.team && event.player && (
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                    {event.team.tag}
                  </span>
                )}
                <span className="max-w-[230px] truncate text-xs text-slate-400">
                  {event.reason}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  {fmtDate(event.createdAt, true)}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function StatTile({
  label,
  value,
  sub,
  icon,
  accent = '#22d3ee'
}: {
  label: string
  value: ReactNode
  sub: string
  icon: ReactNode
  accent?: string
}) {
  return (
    <div className="hud-corners relative border border-white/[0.07] bg-panel/50 px-4 py-3.5 backdrop-blur-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
          {label}
        </span>
        <span className="text-slate-400" style={{ color: hexToRgba(accent, 0.7) }}>
          {icon}
        </span>
      </div>
      <div
        className="mt-1.5 font-display text-2xl font-black leading-none tabular-nums text-white sm:text-3xl"
        style={{ textShadow: `0 0 24px ${hexToRgba(accent, 0.25)}` }}
      >
        {value}
      </div>
      <div className="mt-1 truncate font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
        {sub}
      </div>
    </div>
  )
}

export function LeaderboardScreen({
  initialData,
  settings
}: {
  initialData: LeaderboardData
  settings: AppSettings
}) {
  const [tab, setTab] = useState<Tab>('teams')
  const { lastEventAt } = useRealtime()
  const initialKey = `/api/public/leaderboard?season=${
    initialData.scope.season?.id ?? ''
  }&game=${initialData.scope.game?.id ?? ''}`
  const { data = initialData } = useSWR<LeaderboardData>(initialKey, fetcher, {
    fallbackData: initialData,
    refreshInterval: 15000,
    revalidateOnFocus: true,
    keepPreviousData: true
  })

  const scope = initialData.scope
  const season = scope.season

  const topScore = data.stats.topTeamScore
  const topPlayerScore = data.players[0]?.total ?? 0
  const waitingTeams = data.teams.length > 0 && data.teams.every((team) => team.total === 0)
  const waitingPlayers = data.players.length > 0 && data.players.every((player) => player.total === 0)
  const visibleTeams = data.teams.slice(3)
  const visiblePlayers = data.players.slice(3)
  // Prize money belongs to a single discipline, so an explicit game picks its
  // tournament's pool. In the "all games" view we only use it when the season
  // hosts exactly one game; otherwise the aggregate value from settings is shown.
  const scopedPrizePool =
    data.tournament?.prizePool && (scope.game || scope.games.length === 1)
      ? data.tournament.prizePool
      : settings.prizePool
  const updated = lastEventAt || data.updatedAt

  return (
    <div className="container-wide relative z-10 pb-10 pt-8 sm:pt-10">
      <section className="relative">
        <div className="flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-cyan" />
                live standings // {season?.name.toLowerCase() ?? 'сезон'}
                {scope.game ? ` · ${scope.game.shortName || scope.game.name}` : ' · все игры'}
              </span>
              <span className="hidden h-3 w-px bg-white/10 sm:block" />
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                {settings.organizer}
              </span>
            </div>

            <h1 className="mt-4 font-display text-[clamp(2.5rem,7vw,5.4rem)] font-black uppercase leading-[0.92] tracking-[-0.02em]">
              <span className="bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_35px_rgba(34,211,238,0.18)]">
                {settings.eventName}
              </span>
            </h1>
            <p className="mt-3 max-w-2xl text-balance font-sans text-base font-medium uppercase tracking-[0.14em] text-slate-400 sm:text-lg">
              {settings.eventTagline}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 border border-white/10 bg-white/[0.025] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                <CalendarDays className="h-3.5 w-3.5 text-cyan/90" />
                {settings.eventDates}
              </span>
              <span className="inline-flex items-center gap-2 border border-white/10 bg-white/[0.025] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-cyan/90" />
                {settings.venue}
              </span>
              <span className="inline-flex items-center gap-2 border border-cyan/20 bg-cyan/[0.05] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/90">
                <Trophy className="h-3.5 w-3.5" />
                prize pool {scopedPrizePool}
              </span>
              {data.tournament && (
                <span className="inline-flex items-center gap-2 border border-magenta/20 bg-magenta/[0.05] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-magenta-300">
                  <Swords className="h-3.5 w-3.5" />
                  {data.tournament.status === 'LIVE'
                    ? 'playoff live'
                    : data.tournament.status === 'FINISHED'
                      ? 'tournament finished'
                      : 'playoff draft'}
                </span>
              )}
            </div>

            <ScopeSwitcher scope={scope} basePath="/" className="mt-4" />
          </div>

          <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4 xl:w-[520px] xl:grid-cols-2">
            <StatTile
              label="Команды"
              value={<AnimatedNumber value={data.stats.teams} />}
              sub="в турнирной сетке"
              icon={<Users className="h-4 w-4" />}
              accent="#22d3ee"
            />
            <StatTile
              label="Игроки"
              value={<AnimatedNumber value={data.stats.players} />}
              sub="индивидуальный зачёт"
              icon={<UserRound className="h-4 w-4" />}
              accent="#e879f9"
            />
            <StatTile
              label="Матчи"
              value={
                <span>
                  <AnimatedNumber value={data.stats.finishedMatches} />
                  <span className="ml-1 font-mono text-sm text-slate-400">
                    /{data.stats.matches}
                  </span>
                </span>
              }
              sub="завершено"
              icon={<Swords className="h-4 w-4" />}
              accent="#a3e635"
            />
            <StatTile
              label="Баллы"
              value={<AnimatedNumber value={data.stats.pointsAwarded} />}
              sub="всего начислено"
              icon={<Zap className="h-4 w-4" />}
              accent="#fb923c"
            />
          </div>
        </div>
      </section>

      <div className="divider-gradient my-8 sm:my-10" />

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">top tier // пьедестал</div>
            <h2 className="mt-1 font-display text-lg font-bold uppercase tracking-[0.14em] text-slate-200 sm:text-xl">
              {tab === 'teams'
                ? waitingTeams
                  ? 'Команды'
                  : 'Сильнейшие команды'
                : waitingPlayers
                  ? 'Игроки'
                  : 'Сильнейшие игроки'}
            </h2>
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
            {tab === 'teams'
              ? waitingTeams
                ? `${data.teams.length} команд · баллы ещё не начислены`
                : `${data.teams.length} команд · командный зачёт`
              : waitingPlayers
                ? `${data.players.length} игроков · баллы ещё не начислены`
                : `${data.players.length} игроков · личный зачёт`}
          </div>
        </div>

        {tab === 'teams' ? (
          data.teams.length ? (
            <TeamPodium teams={data.teams} slider={waitingTeams} />
          ) : (
            <EmptyState />
          )
        ) : data.players.length ? (
          <PlayerPodium players={data.players} slider={waitingPlayers} />
        ) : (
          <EmptyState />
        )}
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('teams')}
              className={cn(
                'relative px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] transition sm:px-5',
                tab === 'teams'
                  ? 'border border-cyan/30 bg-cyan/[0.07] text-cyan'
                  : 'border border-transparent text-slate-400 hover:text-slate-300'
              )}
            >
              <Users className="mr-2 inline h-3.5 w-3.5" />
              Командный зачёт
            </button>
            <button
              type="button"
              onClick={() => setTab('players')}
              className={cn(
                'relative px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] transition sm:px-5',
                tab === 'players'
                  ? 'border border-cyan/30 bg-cyan/[0.07] text-cyan'
                  : 'border border-transparent text-slate-400 hover:text-slate-300'
              )}
            >
              <UserRound className="mr-2 inline h-3.5 w-3.5" />
              Индивидуальный
            </button>
          </div>
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
            <Radio className="h-3 w-3 text-cyan/80" />
            updated {fmtDate(updated, true)} MSK
          </span>
        </div>

        <div className="panel mt-3 overflow-hidden">
          <div className="hidden grid-cols-[52px_minmax(0,1fr)_minmax(110px,190px)_120px] items-center gap-x-3 border-b border-white/[0.06] bg-white/[0.02] px-5 py-2.5 md:grid">
            <span className="table-head">rank</span>
            <span className="table-head">{tab === 'teams' ? 'team' : 'player'}</span>
            <span className="table-head">power level</span>
            <span className="table-head text-right">points</span>
          </div>

          <div className="scrollbar-thin max-h-[52vh] overflow-y-auto">
            {tab === 'teams' ? (
              waitingTeams ? (
                <div className="px-5 py-8 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Баллы ещё не начислены · все команды на пьедестале
                </div>
              ) : visibleTeams.length ? (
                visibleTeams.map((team) => (
                  <TeamRow key={team.id} team={team} topScore={topScore} />
                ))
              ) : (
                <div className="px-5 py-8 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Все команды на пьедестале
                </div>
              )
            ) : waitingPlayers ? (
              <div className="px-5 py-8 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                Баллы ещё не начислены · все игроки на пьедестале
              </div>
            ) : visiblePlayers.length ? (
              visiblePlayers.map((player) => (
                <PlayerRow key={player.id} player={player} topScore={topPlayerScore} />
              ))
            ) : (
              <div className="px-5 py-8 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
                Все игроки на пьедестале
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8">
        <LiveFeed events={data.recent} />
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="panel flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <Trophy className="h-8 w-8 text-cyan/75" />
      <p className="font-display text-sm uppercase tracking-[0.16em] text-slate-300">
        Регистрация на турнир
      </p>
      <p className="max-w-md text-sm text-slate-400">
        Приём заявок ещё идёт — таблица заполнится, как только будут объявлены участники.
      </p>
    </div>
  )
}
