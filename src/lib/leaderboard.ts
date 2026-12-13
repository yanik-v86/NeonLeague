import { prisma } from '@/lib/prisma'
import type {
  LeaderboardData,
  PlayerStanding,
  PointEventView,
  TeamStanding
} from '@/lib/types'

const DAY = 24 * 60 * 60 * 1000

function empty() {
  return { total: 0, gain: 0, lastEventAt: null as string | null }
}

export async function getLeaderboardData(): Promise<LeaderboardData> {
  const dayAgo = new Date(Date.now() - DAY)

  const [teamsRaw, playersRaw, teamTotals, playerTotals, teamGains, playerGains, recentRaw, tournament] =
    await Promise.all([
      prisma.team.findMany({
        orderBy: [{ seed: 'asc' }, { createdAt: 'asc' }],
        include: {
          players: {
            where: { isActive: true },
            orderBy: { nickname: 'asc' }
          }
        }
      }),
      prisma.player.findMany({
        where: { isActive: true },
        include: {
          team: {
            select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true }
          }
        }
      }),
      prisma.pointEvent.groupBy({
        by: ['teamId'],
        _sum: { amount: true },
        where: { teamId: { not: null } }
      }),
      prisma.pointEvent.groupBy({
        by: ['playerId'],
        _sum: { amount: true },
        where: { playerId: { not: null } }
      }),
      prisma.pointEvent.groupBy({
        by: ['teamId'],
        _sum: { amount: true },
        where: { teamId: { not: null }, createdAt: { gte: dayAgo } }
      }),
      prisma.pointEvent.groupBy({
        by: ['playerId'],
        _sum: { amount: true },
        where: { playerId: { not: null }, createdAt: { gte: dayAgo } }
      }),
      prisma.pointEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: {
          team: { select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true } },
          player: {
            select: { id: true, nickname: true, fullName: true, role: true, photoUrl: true }
          }
        }
      }),
      prisma.tournament.findFirst({
        orderBy: { createdAt: 'desc' },
        include: {
          matches: {
            where: { status: 'FINISHED' },
            orderBy: [{ round: 'desc' }, { slot: 'asc' }],
            include: {
              winner: {
                select: {
                  id: true,
                  name: true,
                  tag: true,
                  logoUrl: true,
                  accentColor: true
                }
              }
            }
          }
        }
      })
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
    player: event.player
  }))

  const matches = tournament?.matches ?? []
  const finalRound = tournament ? Math.log2(tournament.bracketSize) : 0
  const champion =
    tournament?.matches.find(
      (match) => match.round === finalRound && match.status === 'FINISHED' && match.winner
    )?.winner ?? null

  const finishedMatches = matches.length
  const [allMatches, allPlayersCount] = await Promise.all([
    prisma.match.count(),
    prisma.player.count({ where: { isActive: true } })
  ])

  return {
    teams,
    players,
    recent,
    stats: {
      teams: teams.length,
      players: allPlayersCount,
      matches: allMatches,
      finishedMatches,
      pointsAwarded: teamTotals.reduce((sum, row) => sum + (row._sum.amount ?? 0), 0),
      topTeamScore: teams[0]?.total ?? 0
    },
    tournament: tournament
      ? {
          id: tournament.id,
          name: tournament.name,
          status: tournament.status,
          champion
        }
      : null,
    updatedAt: new Date().toISOString()
  }
}
