'use client'

import { useRouter } from 'next/navigation'
import { CalendarRange, Gamepad2 } from 'lucide-react'
import type { ScopeSelection } from '@/lib/types'
import { cn, hexToRgba } from '@/lib/utils'

function buildHref(
  basePath: string,
  seasonId: string | null | undefined,
  gameId: string | null | undefined
) {
  const params = new URLSearchParams()
  if (seasonId) params.set('season', seasonId)
  if (gameId) params.set('game', gameId)
  const query = params.toString()
  return query ? `${basePath}?${query}` : basePath
}

export function ScopeSwitcher({
  scope,
  basePath,
  className,
  includeInactive = false
}: {
  scope: ScopeSelection
  basePath: string
  className?: string
  includeInactive?: boolean
}) {
  const router = useRouter()
  const { season, game, seasons } = scope
  const games = includeInactive
    ? scope.games
    : scope.games.filter((item) => item.isActive || item.id === game?.id)

  if (!seasons.length) return null

  const changeSeason = (seasonId: string) => {
    router.push(buildHref(basePath, seasonId, game?.id))
  }

  const changeGame = (gameId: string | null) => {
    router.push(buildHref(basePath, season?.id, gameId))
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <div className="inline-flex items-center gap-2 border border-white/10 bg-white/[0.025] px-2.5 py-1.5">
        <CalendarRange className="h-3.5 w-3.5 text-cyan/90" />
        <select
          value={season?.id ?? ''}
          onChange={(event) => changeSeason(event.target.value)}
          aria-label="Сезон"
          className="bg-transparent font-mono text-[11px] uppercase tracking-[0.16em] text-slate-200 outline-none"
        >
          {seasons.map((item) => (
            <option key={item.id} value={item.id} className="bg-abyss text-slate-200">
              {item.name}
              {item.status === 'FINISHED' ? ' · архив' : item.isCurrent ? ' · текущий' : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => changeGame(null)}
          className={cn(
            'inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] transition',
            !game
              ? 'border-cyan/35 bg-cyan/[0.07] text-cyan'
              : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-cyan/25 hover:text-slate-200'
          )}
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          Все игры
        </button>

        {games.map((item) => {
          const active = game?.id === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => changeGame(item.id)}
              title={item.name}
              className={cn(
                'inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] transition',
                !active && 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-200'
              )}
              style={
                active
                  ? {
                      borderColor: hexToRgba(item.accentColor, 0.4),
                      backgroundColor: hexToRgba(item.accentColor, 0.09),
                      color: item.accentColor
                    }
                  : undefined
              }
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: item.accentColor }}
              />
              {item.shortName || item.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
