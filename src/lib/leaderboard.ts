import { prisma } from '@/lib/prisma'
import { gameSelect, resolveScope, serializeGame, type ScopeOptions } from '@/lib/catalog'
import type {
  GameSummary,
  LeaderboardData,
  PlayerStanding,
  PointEventView,
  TeamStanding,
  TournamentStatusValue
} from '@/lib/types'

const DAY = 24 * 60 * 60 * 1000

const teamRef = {
  id: true,
  name: true,
  tag: true,
  logoUrl: true,
  accentColor: true
} as const

function emptyData(scope: LeaderboardData['scope']): LeaderboardData {
  return {
    teams: [],
    players: [],
    recent: [],
    stats: {
      teams: 0,
      players: 0,
      matches: 0,
      finishedMatches: 0,
      pointsAwarded: 0,
      topTeamScore: 0
    },
    scope,
    tournament: null,
    updatedAt: new Date().toISOString()
  }
}

export async function getLeaderboardData(
  options: ScopeOptions & { includeAllTeams?: boolean } = {}
): Promise<LeaderboardData> {
  const scope = await resolveScope(options)
  const { season, game } = scope

  if (!season) {
    const empty = emptyData(scope)
    empty.stats.players = await prisma.player.count({ where: { isActive: true } })
    empty.stats.teams = await prisma.team.count()
    return empty
  }

  const dayAgo = new Date(Date.now() - DAY)
  const eventWhere = { seasonId: season.id, ...(game ? { gameId: game.id } : {}) }
  const tournamentWhere = { seasonId: season.id, ...(game ? { gameId: game.id } : {}) }

  const [entries, seasonEntries, tournaments, teamTotals, playerTotals, teamGains, playerGains, recentRaw] =
    await Promise.all([
      prisma.tournamentEntry.findMany({
        where: { tournament: tournamentWhere },
        select: { teamId: true }
      }),
      prisma.tournamentEntry.findMany({
        where: { tournament: { seasonId: season.id } },
        select: {
          teamId: true,
          tournament: {
            select: {
              gameId: true,
              game: { select: gameSelect }
            }
          }
        }
      }),
      prisma.tournament.findMany({
        where: tournamentWhere,
        orderBy: { createdAt: 'desc' },
        include: {
          game: { select: gameSelect },
          matches: {
            include: { winner: { select: teamRef } }
          }
        }
      }),
      prisma.pointEvent.groupBy({
        by: ['teamId'],
        _sum: { amount: true },
        where: { ...eventWhere, teamId: { not: null } }
      }),
      prisma.pointEvent.groupBy({
        by: ['playerId'],
        _sum: { amount: true },
        where: { ...eventWhere, playerId: { not: null } }
      }),
      prisma.pointEvent.groupBy({
        by: ['teamId'],
        _sum: { amount: true },
        where: { ...eventWhere, teamId: { not: null }, createdAt: { gte: dayAgo } }
      }),
      prisma.pointEvent.groupBy({
        by: ['playerId'],
        _sum: { amount: true },
        where: { ...eventWhere, playerId: { not: null }, createdAt: { gte: dayAgo } }
      }),
      prisma.pointEvent.findMany({
        where: eventWhere,
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: {
          team: { select: teamRef },
          player: {
            select: { id: true, nickname: true, fullName: true, role: true, photoUrl: true }
          },
          game: { select: { id: true, name: true, shortName: true, accentColor: true } }
        }
      })
    ])

  const participantIds = new Set<string>()
  const teamGames = new Map<string, GameSummary[]>()
  for (const entry of entries) {
    participantIds.add(entry.teamId)
  }
  for (const entry of seasonEntries) {
    const list = teamGames.get(entry.teamId) ?? []
    if (!list.some((item) => item.id === entry.tournament.gameId)) {
      list.push(serializeGame(entry.tournament.game))
    }
    teamGames.set(entry.teamId, list)
  }
  for (const row of teamTotals) {
    if (row.teamId) participantIds.add(row.teamId)
  }

  const restrictToParticipants = participantIds.size > 0 && !options.includeAllTeams
  // An explicitly selected game with no data must show an empty board, while
  // a completely fresh season falls back to every team in the league.
  const emptyScope = !restrictToParticipants && Boolean(game) && !options.includeAllTeams
  const teamIds = [...participantIds]

  const eventPlayerIds = playerTotals
    .map((row) => row.playerId)
    .filter((id): id is string => Boolean(id))

  const [teamsRaw, playersRaw, allMatches] = await Promise.all([
    prisma.team.findMany({
      where: options.includeAllTeams
        ? undefined
        : restrictToParticipants
          ? { id: { in: teamIds } }
          : emptyScope
            ? { id: { in: [] } }
            : undefined,
      orderBy: [{ seed: 'asc' }, { createdAt: 'asc' }],
      include: {
        players: {
          where: { isActive: true },
          orderBy: { nickname: 'asc' }
        }
      }
    }),
    prisma.player.findMany({
      where: {
        isActive: true,
        ...(emptyScope
          ? { id: { in: [] } }
          : restrictToParticipants || eventPlayerIds.length
            ? {
                OR: [
                  ...(restrictToParticipants ? [{ teamId: { in: teamIds } }] : []),
                  ...(eventPlayerIds.length ? [{ id: { in: eventPlayerIds } }] : [])
                ]
              }
            : {})
      },
      include: { team: { select: teamRef } }
    }),
    prisma.match.count({ where: { tournament: tournamentWhere } })
  ])

  const teamTotalMap = new Map(teamTotals.map((row) => [row.teamId, row._sum.amount ?? 0]))
  const playerTotalMap = new Map(playerTotals.map((row) => [row.playerId, row._sum.amount ?? 0]))
  const teamGainMap = new Map(teamGains.map((row) => [row.teamId, row._sum.amount ?? 0]))
  const playerGainMap = new Map(playerGains.map((row) => [row.playerId, row._sum.amount ?? 0]))

  const lastTeamEvent = new Map<string, string>()
  const lastPlayerEvent = new Map<string, string>()
  for (const event of recentRaw) {
    const at = event.createdAt.toISOString()
    if (event.teamId && !lastTeamEvent.has(event.teamId)) lastTeamEvent.set(event.teamId, at)
    if (event.playerId && !lastPlayerEvent.has(event.playerId)) lastPlayerEvent.set(event.playerId, at)
  }

  const teams: TeamStanding[] = teamsRaw
    .map((team) => {
      const total = teamTotalMap.get(team.id) ?? 0
      return {
        id: team.id,
        name: team.name,
        tag: team.tag,
        city: team.city,
        motto: team.motto,
        description: team.description,
        logoUrl: team.logoUrl,
        coverUrl: team.coverUrl,
        accentColor: team.accentColor,
        captain: team.captain,
        captainPlayerId: team.captainPlayerId,
        total,
        gain: teamGainMap.get(team.id) ?? 0,
        rank: 0,
        previousRank: null,
        playerCount: team.players.length,
        players: team.players.map((player) => ({
          id: player.id,
          nickname: player.nickname,
          fullName: player.fullName,
          role: player.role,
          photoUrl: player.photoUrl,
          isActive: player.isActive,
          points: playerTotalMap.get(player.id) ?? 0
        })),
        games: teamGames.get(team.id) ?? [],
        lastEventAt: lastTeamEvent.get(team.id) ?? null
      }
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ru'))

  let rank = 0
  let lastTotal: number | null = null
  teams.forEach((team, index) => {
    if (lastTotal === null || team.total !== lastTotal) rank = index + 1
    team.rank = rank
    lastTotal = team.total
  })

  const players: PlayerStanding[] = playersRaw
    .map((player) => ({
      id: player.id,
      nickname: player.nickname,
      fullName: player.fullName,
      role: player.role,
      country: player.country,
      photoUrl: player.photoUrl,
      total: playerTotalMap.get(player.id) ?? 0,
      gain: playerGainMap.get(player.id) ?? 0,
      rank: 0,
      team: player.team,
      lastEventAt: lastPlayerEvent.get(player.id) ?? null
    }))
    .sort((a, b) => b.total - a.total || a.nickname.localeCompare(b.nickname, 'ru'))

  rank = 0
  lastTotal = null
  players.forEach((player, index) => {
    if (lastTotal === null || player.total !== lastTotal) rank = index + 1
    player.rank = rank
    lastTotal = player.total
  })

  const recent: PointEventView[] = recentRaw.map((event) => ({
    id: event.id,
    amount: event.amount,
    reason: event.reason,
    category: event.category,
    createdAt: event.createdAt.toISOString(),
    team: event.team,
    player: event.player,
    game: event.game
  }))

  // Prefer the selected game's tournament, otherwise the most recent one.
  const featured =
    tournaments.find((item) => item.gameId === game?.id) ?? tournaments[0] ?? null
  const finalRound = featured ? Math.log2(featured.bracketSize) : 0
  const champion =
    featured?.matches.find(
      (match) => match.round === finalRound && match.status === 'FINISHED' && match.winner
    )?.winner ?? null

  const allScopeMatches = tournaments.flatMap((item) => item.matches)
  const finishedMatches = allScopeMatches.filter(
    (match) => match.status === 'FINISHED' && !match.isBye
  ).length

  return {
    teams,
    players,
    recent,
    stats: {
      teams: teams.length,
      players: players.length,
      matches: allMatches,
      finishedMatches,
      pointsAwarded: teamTotals.reduce((sum, row) => sum + (row._sum.amount ?? 0), 0),
      topTeamScore: teams[0]?.total ?? 0
    },
    scope,
    tournament: featured
      ? {
          id: featured.id,
          name: featured.name,
          status: featured.status as TournamentStatusValue,
          prizePool: featured.prizePool,
          champion
        }
      : null,
    updatedAt: new Date().toISOString()
  }
}
