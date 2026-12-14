import { prisma } from '@/lib/prisma'
import type { GameSummary, SeasonSummary, ScopeSelection } from '@/lib/types'

export const gameSelect = {
  id: true,
  name: true,
  shortName: true,
  slug: true,
  description: true,
  logoUrl: true,
  coverUrl: true,
  accentColor: true,
  isActive: true,
  sortOrder: true
} as const

export const seasonSelect = {
  id: true,
  number: true,
  name: true,
  description: true,
  status: true,
  startsAt: true,
  endsAt: true,
  isCurrent: true
} as const

export function serializeGame(game: {
  id: string
  name: string
  shortName: string | null
  slug: string
  description: string | null
  logoUrl: string | null
  coverUrl: string | null
  accentColor: string
  isActive: boolean
  sortOrder: number
}): GameSummary {
  return { ...game }
}

export function serializeSeason(season: {
  id: string
  number: number
  name: string
  description: string | null
  status: SeasonSummary['status']
  startsAt: Date | null
  endsAt: Date | null
  isCurrent: boolean
}): SeasonSummary {
  return {
    id: season.id,
    number: season.number,
    name: season.name,
    description: season.description,
    status: season.status,
    startsAt: season.startsAt ? season.startsAt.toISOString() : null,
    endsAt: season.endsAt ? season.endsAt.toISOString() : null,
    isCurrent: season.isCurrent
  }
}

export async function getGames() {
  const rows = await prisma.game.findMany({
    select: { ...gameSelect, _count: { select: { tournaments: true } } },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
  })
  return rows.map(({ _count, ...game }) => ({
    ...serializeGame(game),
    tournaments: _count.tournaments
  }))
}

export async function getSeasons() {
  const rows = await prisma.season.findMany({
    select: {
      ...seasonSelect,
      games: { select: { gameId: true } },
      _count: { select: { tournaments: true } }
    },
    orderBy: { number: 'desc' }
  })
  return rows.map(({ _count, games, ...season }) => ({
    ...serializeSeason(season),
    games: games.length,
    gameIds: games.map((item) => item.gameId),
    tournaments: _count.tournaments
  }))
}

export async function getCurrentSeasonNumber() {
  const season = await prisma.season.findFirst({
    where: { isCurrent: true },
    select: { number: true }
  })
  return season?.number ?? null
}

export type ScopeOptions = {
  seasonId?: string | null
  gameId?: string | null
}

/**
 * Resolves the requested season/game against the catalog. A missing season
 * falls back to the current one, a missing game means "all games".
 */
export async function resolveScope(options: ScopeOptions = {}): Promise<ScopeSelection> {
  const [seasons, allGames] = await Promise.all([getSeasons(), getGames()])
  const season =
    (options.seasonId ? seasons.find((item) => item.id === options.seasonId) : undefined) ??
    seasons.find((item) => item.isCurrent) ??
    seasons[0] ??
    null

  // A season exposes only the games assigned to it. Seasons that were never
  // configured (legacy rows) keep showing the whole catalog.
  const seasonGameIds = season?.gameIds ?? []
  const games = seasonGameIds.length
    ? allGames.filter((item) => seasonGameIds.includes(item.id))
    : allGames

  const game = options.gameId
    ? games.find((item) => item.id === options.gameId) ?? null
    : null

  return { season, game, seasons, games }
}

/** Keeps the very first game and season available on a fresh database. */
export async function ensureDefaultScope() {
  const [gameCount, seasonCount] = await Promise.all([
    prisma.game.count(),
    prisma.season.count()
  ])

  if (gameCount === 0) {
    await prisma.game.create({
      data: {
        name: 'Counter-Strike 2',
        shortName: 'CS2',
        slug: 'cs2',
        description: 'Тактический шутер 5×5 — основная дисциплина лиги.',
        accentColor: '#f59e0b',
        isActive: true,
        sortOrder: 0
      }
    })
  }

  if (seasonCount === 0) {
    await prisma.season.create({
      data: {
        number: 1,
        name: 'Сезон 1',
        description: 'Первый сезон лиги.',
        status: 'LIVE',
        isCurrent: true
      }
    })
  }
}
