import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { gameSelect, resolveScope, serializeGame, serializeSeason, type ScopeOptions } from '@/lib/catalog'
import { drawSides, ensureSideDraw, parseSideDraw } from '@/lib/match-draw'
import { plural } from '@/lib/utils'
import type {
  BracketRound,
  MatchStatusValue,
  MatchView,
  SeasonSummary,
  TournamentData,
  TournamentPageData
} from '@/lib/types'

type RoundMeta = { label: string; shortLabel: string }

/** Formats are stored per depth from the final: final, semis, quarters, R16, R32. */
export const DEFAULT_BEST_OF_BY_DEPTH = '5,5,3,3,3'
const validBestOf = [1, 3, 5, 7]

export function parseBestOfByDepth(value: string | null | undefined): number[] {
  const formats = String(value ?? '')
    .split(',')
    .map((item) => {
      const parsed = Number(item.trim())
      return validBestOf.includes(parsed) ? parsed : 3
    })
  while (formats.length < 5) formats.push(3)
  return formats.slice(0, 5)
}

export function bestOfForRound(
  value: string | null | undefined,
  round: number,
  totalRounds: number
) {
  return parseBestOfByDepth(value)[totalRounds - round] ?? 3
}

export function roundMeta(round: number, totalRounds: number): RoundMeta {
  const fromEnd = totalRounds - round
  if (fromEnd <= 0) return { label: 'ГРАНД-ФИНАЛ', shortLabel: 'FINAL' }
  if (fromEnd === 1) return { label: 'ПОЛУФИНАЛ', shortLabel: 'SF' }
  if (fromEnd === 2) return { label: 'ЧЕТВЕРТЬФИНАЛ', shortLabel: 'QF' }
  const teams = 2 ** (fromEnd + 1)
  return {
    label: teams === 16 ? '1/8 ФИНАЛА' : teams === 32 ? '1/16 ФИНАЛА' : `РАУНД ${round}`,
    shortLabel: teams === 16 ? 'R16' : teams === 32 ? 'R32' : `R${round}`
  }
}

const teamRef = {
  id: true,
  name: true,
  tag: true,
  logoUrl: true,
  accentColor: true
} as const

function roundLabelTotal(bracketSize: number) {
  return Math.max(1, Math.round(Math.log2(bracketSize)))
}

function mapTournament(
  tournament: Awaited<ReturnType<typeof loadTournament>>,
  season: SeasonSummary | null
): TournamentData {
  const totalRounds = roundLabelTotal(tournament.bracketSize)
  const rounds: BracketRound[] = []
  for (let round = 1; round <= totalRounds; round += 1) {
    const meta = roundMeta(round, totalRounds)
    rounds.push({
      round,
      ...meta,
      matches: tournament.matches
        .filter((match) => match.round === round)
        .map<MatchView>((match) => ({
          id: match.id,
          round: match.round,
          slot: match.slot,
          status: match.status,
          isBye: match.isBye,
          bestOf: match.bestOf,
          scoreA: match.scoreA,
          scoreB: match.scoreB,
          winnerId: match.winnerId,
          scheduledAt: match.scheduledAt ? match.scheduledAt.toISOString() : null,
          startedAt: match.startedAt ? match.startedAt.toISOString() : null,
          finishedAt: match.finishedAt ? match.finishedAt.toISOString() : null,
          lastSeenAt: match.lastSeenAt ? match.lastSeenAt.toISOString() : null,
          apiClient: match.apiClient,
          sideDraw: parseSideDraw(match.sideDraw),
          maps: match.maps.map((map) => ({
            mapNumber: map.mapNumber,
            mapName: map.mapName,
            scoreA: map.scoreA,
            scoreB: map.scoreB,
            sideA: map.sideA,
            sideB: map.sideB
          })),
          playerStats: match.playerStats.map((stat) => ({
            mapNumber: stat.mapNumber,
            playerId: stat.playerId,
            nickname: stat.player.nickname,
            teamId: stat.teamId,
            kills: stat.kills,
            deaths: stat.deaths,
            assists: stat.assists,
            mvp: stat.mvp
          })),
          teamA: match.teamA,
          teamB: match.teamB
        }))
    })
  }

  const finalMatch = tournament.matches.find(
    (match) => match.round === totalRounds && match.slot === 0
  )

  return {
    id: tournament.id,
    name: tournament.name,
    subtitle: tournament.subtitle,
    prizePool: tournament.prizePool,
    status: tournament.status,
    bracketSize: tournament.bracketSize,
    winPoints: tournament.winPoints,
    apiEnabled: tournament.apiEnabled,
    championPoints: tournament.championPoints,
    playerWinPoints: tournament.playerWinPoints,
    playerKillPoints: tournament.playerKillPoints,
    playerAssistPoints: tournament.playerAssistPoints,
    playerDeathPoints: tournament.playerDeathPoints,
    playerMvpPoints: tournament.playerMvpPoints,
    bestOfByDepth: tournament.bestOfByDepth,
    totalRounds,
    rounds,
    entries: tournament.entries.map((entry) => ({ teamId: entry.teamId, seed: entry.seed })),
    champion: finalMatch?.status === 'FINISHED' ? finalMatch.winner : null,
    finishedAt:
      finalMatch?.status === 'FINISHED' ? finalMatch.updatedAt.toISOString() : null,
    game: tournament.game ? serializeGame(tournament.game) : null,
    season,
    updatedAt: tournament.updatedAt.toISOString()
  }
}

function loadTournament(tournamentId: string) {
  return prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: {
      game: { select: gameSelect },
      season: { select: { id: true, number: true, name: true, description: true, status: true, startsAt: true, endsAt: true, isCurrent: true } },
      entries: { orderBy: { seed: 'asc' } },
      matches: {
        orderBy: [{ round: 'asc' }, { slot: 'asc' }],
        include: {
          teamA: { select: teamRef },
          teamB: { select: teamRef },
          winner: { select: teamRef },
          apiClient: { select: { id: true, name: true } },
          maps: { orderBy: { mapNumber: 'asc' } },
          playerStats: {
            orderBy: [{ mapNumber: 'asc' }, { playerId: 'asc' }],
            include: { player: { select: { id: true, nickname: true } } }
          }
        }
      }
    }
  })
}

/**
 * Resolves the scope, picks the game to display (explicit game, otherwise the
 * first game that already has a tournament in the season) and loads its bracket.
 */
export async function getTournamentPageData(
  options: ScopeOptions = {}
): Promise<TournamentPageData> {
  const scope = await resolveScope(options)
  const season = scope.season
  if (!season) return { tournament: null, scope }

  let game = scope.game
  if (!game) {
    const seasonGameIds = season.gameIds ?? []
    const tournaments = await prisma.tournament.findMany({
      where: {
        seasonId: season.id,
        ...(seasonGameIds.length ? { gameId: { in: seasonGameIds } } : {})
      },
      select: { game: { select: gameSelect } }
    })
    const games = tournaments
      .map((item) => serializeGame(item.game))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'ru'))
    game = games[0] ?? scope.games.find((item) => item.isActive) ?? scope.games[0] ?? null
  }

  const found = game
    ? await prisma.tournament.findUnique({
        where: { seasonId_gameId: { seasonId: season.id, gameId: game.id } },
        select: { id: true }
      })
    : null
  const tournament = found ? await loadTournament(found.id) : null

  return {
    tournament: tournament ? mapTournament(tournament, serializeSeason(tournament.season)) : null,
    scope: { ...scope, game }
  }
}

export async function getTournamentData(
  options: ScopeOptions = {}
): Promise<TournamentData | null> {
  const { tournament } = await getTournamentPageData(options)
  return tournament
}

/**
 * Creates the single tournament of a (season, game) pair. Every team is
 * pre-entered with its seed so the admin only has to uncheck the absentees.
 */
export async function createTournament(seasonId: string, gameId: string) {
  const [season, game] = await Promise.all([
    prisma.season.findUnique({ where: { id: seasonId } }),
    prisma.game.findUnique({ where: { id: gameId } })
  ])
  if (!season) throw new Error('Сезон не найден')
  if (!game) throw new Error('Игра не найдена')
  if (season.status === 'FINISHED') {
    throw new Error('Сезон в архиве — создавать в нём турниры нельзя')
  }

  // The season defines which disciplines it hosts. Seasons without any
  // assignment (legacy rows) keep accepting every game.
  const seasonGames = await prisma.seasonGame.count({ where: { seasonId } })
  if (seasonGames > 0) {
    const assigned = await prisma.seasonGame.findUnique({
      where: { seasonId_gameId: { seasonId, gameId } },
      select: { seasonId: true }
    })
    if (!assigned) {
      throw new Error('Эта игра не входит в выбранный сезон. Добавьте её в настройках сезона.')
    }
  }

  const existing = await prisma.tournament.findUnique({
    where: { seasonId_gameId: { seasonId, gameId } },
    select: { id: true }
  })
  if (existing) return loadTournament(existing.id)

  const teams = await prisma.team.findMany({
    orderBy: [{ seed: 'asc' }, { createdAt: 'asc' }],
    select: { id: true }
  })

  const created = await prisma.tournament.create({
    data: {
      seasonId,
      gameId,
      name: `${game.name} · ${season.name}`,
      subtitle: 'Плей-офф · путь команд до гранд-финала',
      bracketSize: Math.min(32, Math.max(2, 2 ** Math.ceil(Math.log2(Math.max(teams.length, 2))))),
      winPoints: 3,
      bestOfByDepth: DEFAULT_BEST_OF_BY_DEPTH,
      entries: {
        create: teams.map((team, index) => ({ teamId: team.id, seed: index + 1 }))
      }
    }
  })

  return loadTournament(created.id)
}

/** Standard bracket seed order, e.g. 8 -> [1,8,4,5,2,7,3,6]. */
export function seedOrder(size: number) {
  let order = [1]
  while (order.length < size) {
    const nextSize = order.length * 2 + 1
    const next: number[] = []
    for (const seed of order) {
      next.push(seed, nextSize - seed)
    }
    order = next
  }
  return order
}

const validSizes = [2, 4, 8, 16, 32]

export async function generateBracket(tournamentId: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: { season: { select: { status: true } } }
  })
  if (!tournament) throw new Error('Турнир не найден')
  if (tournament.season.status === 'FINISHED') {
    throw new Error('Сезон в архиве — формировать сетку нельзя')
  }
  if (!validSizes.includes(tournament.bracketSize)) {
    throw new Error('Размер сетки должен быть 2, 4, 8, 16 или 32 команды')
  }

  const entries = await prisma.tournamentEntry.findMany({
    where: { tournamentId },
    orderBy: { seed: 'asc' },
    select: { teamId: true, seed: true }
  })
  if (entries.length < 2) {
    throw new Error('Для сетки нужно минимум 2 команды. Отметьте участников турнира.')
  }
  if (entries.length > tournament.bracketSize) {
    throw new Error(
      `Участников больше, чем слотов в сетке (${entries.length} из ${tournament.bracketSize}). Увеличьте размер сетки или уберите команды.`
    )
  }

  const size = tournament.bracketSize
  const order = seedOrder(size)
  const totalRounds = Math.round(Math.log2(size))

  // Players are placed by the seed of their tournament entry. Seeds may have
  // holes, so entries that do not fit a slot fill the free ones in order.
  const seedMap = new Map<number, { teamId: string }>()
  const unseeded: { teamId: string }[] = []
  for (const entry of entries) {
    if (entry.seed >= 1 && entry.seed <= size && !seedMap.has(entry.seed)) {
      seedMap.set(entry.seed, { teamId: entry.teamId })
    } else {
      unseeded.push({ teamId: entry.teamId })
    }
  }
  let fill = 1
  for (const entry of unseeded) {
    while (seedMap.has(fill)) fill += 1
    if (fill > size) break
    seedMap.set(fill, entry)
    fill += 1
  }

  const rows: {
    tournamentId: string
    round: number
    slot: number
    teamAId?: string
    teamBId?: string
    bestOf: number
  }[] = []

  for (let round = 1; round <= totalRounds; round += 1) {
    const matchesInRound = size / 2 ** round
    for (let slot = 0; slot < matchesInRound; slot += 1) {
      if (round === 1) {
        const first = seedMap.get(order[slot * 2])
        const second = seedMap.get(order[slot * 2 + 1])
        rows.push({
          tournamentId,
          round,
          slot,
          teamAId: first?.teamId,
          teamBId: second?.teamId,
          bestOf: bestOfForRound(tournament.bestOfByDepth, round, totalRounds)
        })
      } else {
        rows.push({
          tournamentId,
          round,
          slot,
          bestOf: bestOfForRound(tournament.bestOfByDepth, round, totalRounds)
        })
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.pointEvent.deleteMany({
      where: { match: { tournamentId } }
    })
    await tx.match.deleteMany({ where: { tournamentId } })
    await tx.match.createMany({ data: rows })
    await tx.tournament.update({
      where: { id: tournamentId },
      data: { status: 'DRAFT' }
    })
  })

  await recomputeBracket(tournamentId)
}

type TournamentAwardConfig = {
  id: string
  name: string
  seasonId: string
  gameId: string
  winPoints: number
  championPoints: number
  playerWinPoints: number
  playerKillPoints: number
  playerAssistPoints: number
  playerDeathPoints: number
  playerMvpPoints: number
}

type AwardDraft = {
  dedupeKey: string
  amount: number
  category: string
  reason: string
  seasonId: string
  gameId: string
  teamId: string | null
  playerId: string | null
  matchId: string
}

type AwardMatch = {
  id: string
  round: number
  slot: number
  status: string
  isBye: boolean
  winnerId: string | null
  teamAId: string | null
  teamBId: string | null
}

/**
 * Rebuilds every automatic award of a tournament in place. Keys are stable
 * (match/team, match/player, champion) so manual edits to results can add,
 * update or remove them without ever duplicating points.
 */
async function syncTournamentAwards(
  tx: Prisma.TransactionClient,
  tournament: TournamentAwardConfig,
  matches: AwardMatch[],
  totalRounds: number
) {
  const matchIds = matches.map((match) => match.id)
  if (matchIds.length === 0) return

  const existing = await tx.pointEvent.findMany({
    where: { matchId: { in: matchIds } }
  })
  const desired = new Map<string, AwardDraft>()

  for (const match of matches) {
    const eligible =
      match.status === 'FINISHED' && Boolean(match.winnerId) && !match.isBye
    if (!eligible || !match.winnerId) continue
    const meta = roundMeta(match.round, totalRounds)
    if (tournament.winPoints > 0) {
      desired.set(`match-team:${match.id}`, {
        dedupeKey: `match-team:${match.id}`,
        amount: tournament.winPoints,
        category: 'MATCH',
        reason: `Победа · ${meta.label}`,
        seasonId: tournament.seasonId,
        gameId: tournament.gameId,
        teamId: match.winnerId,
        playerId: null,
        matchId: match.id
      })
    }
  }

  const hasPlayerScoring = [
    tournament.playerWinPoints,
    tournament.playerKillPoints,
    tournament.playerAssistPoints,
    tournament.playerDeathPoints,
    tournament.playerMvpPoints
  ].some((value) => value !== 0)

  if (hasPlayerScoring) {
    const finishedIds = matches
      .filter((match) => match.status === 'FINISHED' && match.winnerId && !match.isBye)
      .map((match) => match.id)
    if (finishedIds.length > 0) {
      const stats = await tx.matchPlayerStat.findMany({
        where: { matchId: { in: finishedIds } }
      })
      const aggregated = new Map<
        string,
        {
          matchId: string
          playerId: string
          teamId: string
          kills: number
          deaths: number
          assists: number
          mvp: number
        }
      >()
      for (const row of stats) {
        const key = `${row.matchId}:${row.playerId}`
        const current = aggregated.get(key)
        if (current) {
          current.kills += row.kills
          current.deaths += row.deaths
          current.assists += row.assists
          current.mvp += row.mvp
        } else {
          aggregated.set(key, {
            matchId: row.matchId,
            playerId: row.playerId,
            teamId: row.teamId,
            kills: row.kills,
            deaths: row.deaths,
            assists: row.assists,
            mvp: row.mvp
          })
        }
      }
      const matchMap = new Map(matches.map((match) => [match.id, match]))
      for (const item of aggregated.values()) {
        const match = matchMap.get(item.matchId)
        if (!match || match.status !== 'FINISHED' || !match.winnerId) continue
        const amount =
          (item.teamId === match.winnerId ? tournament.playerWinPoints : 0) +
          item.kills * tournament.playerKillPoints +
          item.assists * tournament.playerAssistPoints +
          item.deaths * tournament.playerDeathPoints +
          item.mvp * tournament.playerMvpPoints
        if (amount === 0) continue
        const meta = roundMeta(match.round, totalRounds)
        desired.set(`match-player:${match.id}:${item.playerId}`, {
          dedupeKey: `match-player:${match.id}:${item.playerId}`,
          amount,
          category: 'MATCH',
          reason: `Матч · ${meta.label}`,
          seasonId: tournament.seasonId,
          gameId: tournament.gameId,
          teamId: null,
          playerId: item.playerId,
          matchId: match.id
        })
      }
    }
  }

  const finalMatch = matches.find(
    (match) => match.round === totalRounds && match.slot === 0
  )
  if (
    finalMatch?.status === 'FINISHED' &&
    finalMatch.winnerId &&
    tournament.championPoints > 0
  ) {
    desired.set(`match-champion:${finalMatch.id}`, {
      dedupeKey: `match-champion:${finalMatch.id}`,
      amount: tournament.championPoints,
      category: 'MATCH',
      reason: `Победа в турнире · ${tournament.name}`,
      seasonId: tournament.seasonId,
      gameId: tournament.gameId,
      teamId: finalMatch.winnerId,
      playerId: null,
      matchId: finalMatch.id
    })
  }

  const existingByKey = new Map(
    existing
      .filter((event) => Boolean(event.dedupeKey))
      .map((event) => [event.dedupeKey as string, event])
  )

  for (const [key, draft] of desired) {
    const current = existingByKey.get(key)
    const data = {
      amount: draft.amount,
      category: draft.category,
      reason: draft.reason,
      seasonId: draft.seasonId,
      gameId: draft.gameId,
      teamId: draft.teamId,
      playerId: draft.playerId,
      matchId: draft.matchId
    }
    if (current) {
      if (
        current.amount !== draft.amount ||
        current.category !== draft.category ||
        current.reason !== draft.reason ||
        current.seasonId !== draft.seasonId ||
        current.gameId !== draft.gameId ||
        current.teamId !== draft.teamId ||
        current.playerId !== draft.playerId ||
        current.matchId !== draft.matchId
      ) {
        await tx.pointEvent.update({ where: { id: current.id }, data })
      }
    } else {
      await tx.pointEvent.create({ data: { ...data, dedupeKey: key } })
    }
  }

  for (const event of existing) {
    if (!event.dedupeKey || !desired.has(event.dedupeKey)) {
      await tx.pointEvent.delete({ where: { id: event.id } })
    }
  }
}

export async function recomputeBracket(tournamentId: string) {
  await prisma.$transaction(async (tx) => {
    const tournament = await tx.tournament.findUnique({
      where: { id: tournamentId }
    })
    if (!tournament) return

    const totalRounds = Math.max(1, Math.round(Math.log2(tournament.bracketSize)))
    let matches = await tx.match.findMany({
      where: { tournamentId },
      orderBy: [{ round: 'asc' }, { slot: 'asc' }]
    })

    // Byes can only happen in the first round. A first-round slot with a
    // single team auto-advances; a completely empty slot is marked as a
    // resolved "dead" bye so later rounds know no team will arrive from it.
    for (const match of matches.filter((item) => item.round === 1)) {
      const loneTeam = match.teamAId ?? match.teamBId
      const hasBoth = Boolean(match.teamAId && match.teamBId)
      const hasOne = Boolean(loneTeam) && !hasBoth
      const isEmpty = !match.teamAId && !match.teamBId
      if (hasOne && loneTeam) {
        if (
          !match.isBye ||
          match.winnerId !== loneTeam ||
          match.status !== 'FINISHED'
        ) {
          await tx.match.update({
            where: { id: match.id },
            data: {
              winnerId: loneTeam,
              isBye: true,
              status: 'FINISHED',
              scoreA: null,
              scoreB: null
            }
          })
          match.winnerId = loneTeam
          match.isBye = true
          match.status = 'FINISHED'
          match.scoreA = null
          match.scoreB = null
        }
      } else if (isEmpty) {
        if (!match.isBye || match.winnerId !== null || match.status !== 'FINISHED') {
          await tx.match.update({
            where: { id: match.id },
            data: {
              winnerId: null,
              isBye: true,
              status: 'FINISHED',
              scoreA: null,
              scoreB: null
            }
          })
          match.winnerId = null
          match.isBye = true
          match.status = 'FINISHED'
          match.scoreA = null
          match.scoreB = null
        }
      } else if (match.isBye) {
        await tx.match.update({
          where: { id: match.id },
          data: {
            winnerId: null,
            isBye: false,
            status: 'SCHEDULED',
            scoreA: null,
            scoreB: null
          }
        })
        match.winnerId = null
        match.isBye = false
        match.status = 'SCHEDULED'
      }
    }

    // Propagate winners into every later round. A changed participant resets
    // that match (and therefore everything downstream of it). When both feeder
    // matches are resolved but only one (or no) team arrives, the match is an
    // internal bye: the present team advances automatically.
    for (let round = 2; round <= totalRounds; round += 1) {
      const nextRound = matches.filter((item) => item.round === round)
      for (const next of nextRound) {
        const feederA = matches.find(
          (item) => item.round === round - 1 && item.slot === next.slot * 2
        )
        const feederB = matches.find(
          (item) => item.round === round - 1 && item.slot === next.slot * 2 + 1
        )
        const teamAId =
          feederA?.status === 'FINISHED' ? feederA.winnerId : null
        const teamBId =
          feederB?.status === 'FINISHED' ? feederB.winnerId : null
        const resolved =
          feederA?.status === 'FINISHED' && feederB?.status === 'FINISHED'

        if (next.teamAId !== teamAId || next.teamBId !== teamBId) {
          await tx.match.update({
            where: { id: next.id },
            data: {
              teamAId,
              teamBId,
              scoreA: null,
              scoreB: null,
              winnerId: null,
              status: 'SCHEDULED',
              isBye: false,
              sideDraw: Prisma.DbNull
            }
          })
          next.teamAId = teamAId
          next.teamBId = teamBId
          next.scoreA = null
          next.scoreB = null
          next.winnerId = null
          next.status = 'SCHEDULED'
          next.isBye = false
          next.sideDraw = null
        }

        if (resolved) {
          const bothTeams = Boolean(next.teamAId && next.teamBId)
          const loneTeam = next.teamAId ?? next.teamBId
          if (!bothTeams) {
            if (
              !next.isBye ||
              next.status !== 'FINISHED' ||
              next.winnerId !== loneTeam
            ) {
              await tx.match.update({
                where: { id: next.id },
                data: {
                  winnerId: loneTeam,
                  isBye: true,
                  status: 'FINISHED',
                  scoreA: null,
                  scoreB: null
                }
              })
              next.winnerId = loneTeam
              next.isBye = true
              next.status = 'FINISHED'
              next.scoreA = null
              next.scoreB = null
            }
          } else if (next.isBye) {
            await tx.match.update({
              where: { id: next.id },
              data: {
                winnerId: null,
                isBye: false,
                status: 'SCHEDULED',
                scoreA: null,
                scoreB: null
              }
            })
            next.winnerId = null
            next.isBye = false
            next.status = 'SCHEDULED'
          } else if (
            next.status === 'FINISHED' &&
            (!next.winnerId ||
              (next.winnerId !== next.teamAId && next.winnerId !== next.teamBId))
          ) {
            await tx.match.update({
              where: { id: next.id },
              data: { winnerId: null, status: 'SCHEDULED' }
            })
            next.winnerId = null
            next.status = 'SCHEDULED'
          }
        }
      }
    }

    const freshMatches = await tx.match.findMany({
      where: { tournamentId }
    })

    // Every active match keeps a site-generated CT/T draw in sync with its
    // series format. A valid existing draw is preserved once it is generated.
    for (const match of freshMatches) {
      const ready =
        match.status !== 'FINISHED' &&
        !match.isBye &&
        Boolean(match.teamAId && match.teamBId)
      if (!ready) continue
      if (!ensureSideDraw(match.sideDraw, match.bestOf)) {
        const nextDraw = drawSides(match.bestOf)
        await tx.match.update({
          where: { id: match.id },
          data: { sideDraw: nextDraw as unknown as Prisma.InputJsonValue }
        })
        match.sideDraw = nextDraw as unknown as Prisma.JsonValue
      }
    }

    await syncTournamentAwards(tx, tournament, freshMatches, totalRounds)

    const finalMatch = freshMatches.find(
      (match) => match.round === totalRounds && match.slot === 0
    )
    if (finalMatch?.status === 'FINISHED' && finalMatch.winnerId) {
      await tx.tournament.update({
        where: { id: tournamentId },
        data: { status: 'FINISHED' }
      })
    } else if (tournament.status === 'FINISHED') {
      await tx.tournament.update({
        where: { id: tournamentId },
        data: { status: 'LIVE' }
      })
    }
  })
}

export type MatchUpdateInput = {
  scoreA?: number | null
  scoreB?: number | null
  status?: MatchStatusValue
  bestOf?: number
  scheduledAt?: string | null
  teamAId?: string | null
  teamBId?: string | null
}

export async function updateMatch(matchId: string, input: MatchUpdateInput) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { tournament: true }
  })
  if (!match) throw new Error('Матч не найден')

  const totalRounds = Math.max(1, Math.round(Math.log2(match.tournament.bracketSize)))
  let teamAId = match.teamAId
  let teamBId = match.teamBId

  if (match.round === 1) {
    if (input.teamAId !== undefined) teamAId = input.teamAId || null
    if (input.teamBId !== undefined) teamBId = input.teamBId || null
  }
  if (teamAId && teamBId && teamAId === teamBId) {
    throw new Error('Одна и та же команда не может играть сама с собой')
  }

  const status = input.status ?? match.status
  const scoreA = input.scoreA !== undefined ? input.scoreA : match.scoreA
  const scoreB = input.scoreB !== undefined ? input.scoreB : match.scoreB
  const bestOf = input.bestOf ?? match.bestOf
  if (![1, 3, 5, 7].includes(bestOf)) throw new Error('Некорректный формат матча')
  const winsNeeded = (bestOf + 1) / 2

  let winnerId: string | null = null
  let isBye = match.isBye
  if (status === 'FINISHED') {
    if (teamAId && teamBId) {
      if (scoreA === null || scoreB === null) {
        throw new Error('Для завершённого матча укажите счёт обеих команд')
      }
      if (scoreA === scoreB) throw new Error('Счёт не может быть ничейным')
      // A finished series must respect its format: the winner takes exactly
      // winsNeeded maps and the loser fewer. Tech wins are entered as e.g. 3:0.
      const high = Math.max(scoreA, scoreB)
      const low = Math.min(scoreA, scoreB)
      if (high !== winsNeeded || low >= winsNeeded) {
        throw new Error(
          `Формат BO${bestOf}: победитель берёт ровно ${winsNeeded} ${plural(
            winsNeeded,
            'карту',
            'карты',
            'карт'
          )}, проигравший — меньше`
        )
      }
      winnerId = scoreA > scoreB ? teamAId : teamBId
      isBye = false
    } else if (match.round === 1 && (teamAId || teamBId)) {
      winnerId = teamAId ?? teamBId
      isBye = true
    } else {
      throw new Error('Нельзя завершить матч, пока не определены обе команды')
    }
  } else if (status === 'LIVE') {
    // Intermediate scores are fine, but a team that already reached winsNeeded
    // means the series is over — the match must be finished instead.
    if ((scoreA !== null && scoreA >= winsNeeded) || (scoreB !== null && scoreB >= winsNeeded)) {
      throw new Error(
        `Формат BO${bestOf}: счёт ${winsNeeded} уже означает победу в серии — завершите матч`
      )
    }
    winnerId = null
    isBye = false
  } else {
    winnerId = null
    isBye = false
  }

  const participantsChanged =
    teamAId !== match.teamAId || teamBId !== match.teamBId
  const formatChanged = bestOf !== match.bestOf

  await prisma.match.update({
    where: { id: matchId },
    data: {
      teamAId,
      teamBId,
      scoreA: status === 'FINISHED' && isBye ? null : scoreA,
      scoreB: status === 'FINISHED' && isBye ? null : scoreB,
      status,
      winnerId,
      isBye,
      bestOf,
      ...(participantsChanged || formatChanged ? { sideDraw: Prisma.DbNull } : {}),
      startedAt:
        status === 'SCHEDULED' ? null : match.startedAt ?? new Date(),
      finishedAt:
        status === 'FINISHED' ? match.finishedAt ?? new Date() : null,
      scheduledAt:
        input.scheduledAt !== undefined
          ? input.scheduledAt
            ? new Date(input.scheduledAt)
            : null
          : match.scheduledAt
    }
  })

  // The very first live/finished match moves a draft tournament into LIVE.
  if (status !== 'SCHEDULED' && match.tournament.status === 'DRAFT') {
    await prisma.tournament.update({
      where: { id: match.tournamentId },
      data: { status: 'LIVE' }
    })
  }

  await recomputeBracket(match.tournamentId)
  return getTournamentData({
    seasonId: match.tournament.seasonId,
    gameId: match.tournament.gameId
  })
}

export async function resetBracket(tournamentId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.pointEvent.deleteMany({
      where: { match: { tournamentId } }
    })
    await tx.match.deleteMany({ where: { tournamentId } })
    await tx.tournament.update({
      where: { id: tournamentId },
      data: { status: 'DRAFT' }
    })
  })
}
