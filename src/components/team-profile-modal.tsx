'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowUpRight,
  MapPin,
  Shield,
  Sparkles,
  Trophy,
  Users,
  X
} from 'lucide-react'
import { AnimatedNumber } from '@/components/animated-number'
import { PlayerAvatar } from '@/components/player-avatar'
import { TeamLogo } from '@/components/team-logo'
import type { TeamRef, TeamStanding } from '@/lib/types'
import { cn, fmtSigned, hexToRgba, isSafeImageUrl } from '@/lib/utils'

type TeamProfileModalProps = {
  team: TeamStanding | null
  /** Basic team shape shown while the full profile is loading. */
  preview?: TeamRef | null
  loading?: boolean
  onClose: () => void
}

export function TeamProfileModal({
  team,
  preview,
  loading = false,
  onClose
}: TeamProfileModalProps) {
  const [mounted, setMounted] = useState(false)
  const open = Boolean(team || preview)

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

  if (!open) return null

  const identity = team ?? preview
  const accent = identity?.accentColor || '#22d3ee'

  const content = (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-void/85 p-0 backdrop-blur-md sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-busy={loading}
      aria-label={identity ? `Профиль команды ${identity.name}` : 'Профиль команды'}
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
          {isSafeImageUrl(team?.coverUrl) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={team?.coverUrl as string}
              alt=""
              className="cover-art h-full w-full object-cover opacity-85"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background: `linear-gradient(135deg, ${hexToRgba(accent, 0.25)}, var(--cover-fallback))`
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/40 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-px" style={{ backgroundColor: accent }} />
        </div>

        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex items-end gap-4 sm:-mt-16">
            <TeamLogo
              name={identity?.name ?? ''}
              tag={identity?.tag}
              logoUrl={identity?.logoUrl}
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
                  {identity?.tag}
                </span>
                {team?.city && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                    <MapPin className="h-3 w-3" />
                    {team.city}
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-[0.05em] text-white sm:text-3xl">
                {identity?.name}
              </h2>
            </div>
          </div>

          {team ? (
            <>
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
                <ModalStat
                  label="Ранг"
                  value={`#${team.rank}`}
                  accent={accent}
                  icon={<Trophy className="h-3.5 w-3.5" />}
                />
                <ModalStat
                  label="Баллы"
                  value={<AnimatedNumber value={team.total} />}
                  accent={accent}
                  icon={<Sparkles className="h-3.5 w-3.5" />}
                />
                <ModalStat
                  label="Игроки"
                  value={String(team.playerCount)}
                  icon={<Users className="h-3.5 w-3.5" />}
                />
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
                {team.players.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {team.players.map((player) => {
                      const isCaptain =
                        team.captainPlayerId === player.id ||
                        (!team.captainPlayerId && team.captain === player.nickname)
                      return (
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
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-display text-[12px] font-bold uppercase tracking-[0.08em] text-slate-200">
                              {player.nickname}
                            </span>
                            {isCaptain && (
                              <span className="border border-amber-300/35 bg-amber-300/[0.08] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200">
                                капитан
                              </span>
                            )}
                          </div>
                          <div className="truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                            {[player.role, player.fullName].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                        <div className="font-mono text-sm font-bold tabular-nums text-slate-300">
                          {player.points}
                        </div>
                      </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="border border-dashed border-white/10 px-3 py-4 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                    Состав пока не объявлен
                  </p>
                )}
              </div>
            </>
          ) : (
            <ProfileSkeleton loading={loading} accent={accent} />
          )}
        </div>
      </div>
    </div>
  )

  return mounted ? createPortal(content, document.body) : content
}

function ProfileSkeleton({ loading, accent }: { loading: boolean; accent: string }) {
  if (!loading) {
    return (
      <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
        Профиль команды пока недоступен
      </p>
    )
  }

  return (
    <div className="mt-5 space-y-4" aria-label="Загрузка профиля">
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em]">
        <span
          className="h-1.5 w-1.5 animate-pulse-dot rounded-full"
          style={{ backgroundColor: accent }}
        />
        <span className="text-slate-400">синхронизация профиля…</span>
      </div>
      <div className="space-y-2">
        <SkeletonLine className="h-3 w-2/3" />
        <SkeletonLine className="h-3 w-full" />
        <SkeletonLine className="h-3 w-4/5" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <SkeletonLine key={index} className="h-16" />
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <SkeletonLine key={index} className="h-14" />
        ))}
      </div>
    </div>
  )
}

function SkeletonLine({ className }: { className?: string }) {
  return <span className={cn('block animate-pulse rounded-sm bg-white/[0.05]', className)} />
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
