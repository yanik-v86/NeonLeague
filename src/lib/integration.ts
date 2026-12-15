import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  drawSides,
  ensureSideDraw,
  parseSideDraw,
  sideDrawForMap,
  type SideDrawEntry
} from '@/lib/match-draw'
import { roundMeta, updateMatch } from '@/lib/tournament'
import type { IntegrationMapInput } from '@/lib/schemas'

const STALE_AFTER_MS = 10 * 60 * 1000

export class IntegrationError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.name = 'IntegrationError'
    this.status = status
  }
}

export type IntegrationClient = {
  id: string
  name: string
  gameId: string
  game: { id: string; name: string; slug: string; shortName?: string | null }
}

export function mapsToWin(bestOf: number) {
  return (bestOf + 1) / 2
}

function isStale(lastSeenAt: Date | null) {
  if (!lastSeenAt) return true
  return Date.now() - lastSeenAt.getTime() > STALE_AFTER_MS
}

const fullMatchInclude = Prisma.validator<Prisma.MatchInclude>()({
  tournament: {
    include: {
      game: { select: { id: true, name: true, slug: true, shortName: true, accentColor: true } },
      season: { select: { id: true, number: true, name: true } }
    }
  },
  apiClient: { select: { id: true, name: true } },
  teamA: {
    include: {
      captainPlayer: { select: { id: true, nickname: true } },
      players: {
        where: { isActive: true },
        orderBy: { nickname: 'asc' },
        include: { accounts: true }
      }
    }
  },
  teamB: {
    include: {
      captainPlayer: { select: { id: true, nickname: true } },
      players: {
        where: { isActive: true },
        orderBy: { nickname: 'asc' },
        include: { accounts: true }
      }
    }
  },
  maps: { orderBy: { mapNumber: 'asc' } },
  playerStats: {
    orderBy: [{ mapNumber: 'asc' }, { playerId: 'asc' }],
    include: { player: { select: { id: true, nickname: true } } }
  },
  awards: {
    orderBy: { createdAt: 'asc' },
    include: {
      player: { select: { id: true, nickname: true } },
      team: { select: { id: true, name: true, tag: true } }
    }
  }
})

function loadIntegrationMatch(matchId: string) {
  return prisma.match.findUnique({
    where: { id: matchId },
    include: fullMatchInclude
  })
}

type LoadedMatch = NonNullable<Awaited<ReturnType<typeof loadIntegrationMatch>>>

function rosterExternalId(
  player: { accounts: { gameId: string; externalId: string }[] },
  gameId: string
) {
  return player.accounts.find((account) => account.gameId === gameId)?.externalId ?? null
}

type RosterEntry = {
  playerId: string
  teamId: string
  nickname: string
  externalId: string | null
}

function buildMatchRoster(match: LoadedMatch) {
  if (!match.teamAId || !match.teamBId || !match.teamA || !match.teamB) return []
  const entries: RosterEntry[] = []
  for (const [teamId, team] of [
    [match.teamAId, match.teamA],
    [match.teamBId, match.teamB]
  ] as const) {
    for (const player of team.players) {
      entries.push({
        playerId: player.id,
        teamId,
        nickname: player.nickname,
        externalId: rosterExternalId(player, match.tournament.gameId)
      })
    }
  }
  return entries
}

function resolveRosterPlayer(
  entries: RosterEntry[],
  input: IntegrationMapInput['players'][number]
): RosterEntry {
  const matched: RosterEntry[] = []

  if (input.playerId) {
    const entry = entries.find((item) => item.playerId === input.playerId)
    if (!entry) {
      throw new IntegrationError(
        `Игрок с ID на сайте ${input.playerId} не найден в составах этого матча`,
        422
      )
    }
    matched.push(entry)
  }

  if (input.externalId) {
    const entry = entries.find((item) => item.externalId === input.externalId)
    if (!entry) {
      throw new IntegrationError(
        `Игрок с игровым ID ${input.externalId} не найден в составах этого матча`,
        422
      )
    }
    matched.push(entry)
  }

  if (input.nickname) {
    const normalized = input.nickname.trim().toLowerCase()
    const candidates = entries.filter(
      (item) => item.nickname.trim().toLowerCase() === normalized
    )
    if (candidates.length === 0) {
      throw new IntegrationError(
        `Игрок с никнеймом ${input.nickname} не найден в составах этого матча`,
        422
      )
    }
    if (candidates.length > 1) {
      throw new IntegrationError(
        `Никнейм ${input.nickname} встречается в составах нескольких игроков — укажите playerId или externalId`,
        422
      )
    }
    matched.push(candidates[0])
  }

  if (matched.length === 0) {
    throw new IntegrationError(
      'Укажите один из идентификаторов игрока: externalId, playerId или nickname',
      422
    )
  }

  const [first] = matched
  if (matched.some((item) => item.playerId !== first.playerId)) {
    throw new IntegrationError('Идентификаторы игрока указывают на разных игроков', 422)
  }
  return first
}

function serializeTeam(
  team: LoadedMatch['teamA'],
  gameId: string
) {
  if (!team) return null
  const captainId = team.captainPlayerId
  const fallbackCaptain = team.captain
  return {
    id: team.id,
    name: team.name,
    tag: team.tag,
    logoUrl: team.logoUrl,
    accentColor: team.accentColor,
    captain: team.captainPlayer?.nickname ?? fallbackCaptain ?? null,
    captainPlayerId: captainId,
    players: team.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
      fullName: player.fullName,
      role: player.role,
      externalId: rosterExternalId(player, gameId),
      isCaptain: captainId
        ? player.id === captainId
        : Boolean(fallbackCaptain && player.nickname === fallbackCaptain)
    }))
  }
}

function serializeMatch(match: LoadedMatch) {
  const bestOf = match.bestOf
  const winsNeeded = mapsToWin(bestOf)
  const totalRounds = Math.max(1, Math.round(Math.log2(match.tournament.bracketSize)))
  const meta = roundMeta(match.round, totalRounds)
  const sideDraw = ensureSideDraw(match.sideDraw, bestOf) ?? parseSideDraw(match.sideDraw)
  const maps = match.maps.map((map) => ({
    mapNumber: map.mapNumber,
    mapName: map.mapName,
    scoreA: map.scoreA,
    scoreB: map.scoreB,
    sideA: map.sideA,
    sideB: map.sideB
  }))
  const mapsWonA = maps.filter((map) => map.scoreA > map.scoreB).length
  const mapsWonB = maps.filter((map) => map.scoreB > map.scoreA).length
  const teamA = serializeTeam(match.teamA, match.tournament.gameId)
  const teamB = serializeTeam(match.teamB, match.tournament.gameId)
  const externalByPlayer = new Map<string, string>()
  for (const player of [...(teamA?.players ?? []), ...(teamB?.players ?? [])]) {
    if (player.externalId) externalByPlayer.set(player.id, player.externalId)
  }

  return {
    match: {
      id: match.id,
      status: match.status,
      isBye: match.isBye,
      round: match.round,
      slot: match.slot,
      bestOf,
      mapsToWin: winsNeeded,
      maxMaps: bestOf,
      scheduledAt: match.scheduledAt?.toISOString() ?? null,
      startedAt: match.startedAt?.toISOString() ?? null,
      finishedAt: match.finishedAt?.toISOString() ?? null,
      lastSeenAt: match.lastSeenAt?.toISOString() ?? null,
      stale: match.status === 'LIVE' && isStale(match.lastSeenAt),
      scoreA: match.scoreA,
      scoreB: match.scoreB,
      winnerTeamId: match.winnerId,
      server: match.apiClient
    },
    tournament: {
      id: match.tournament.id,
      name: match.tournament.name,
      subtitle: match.tournament.subtitle,
      apiEnabled: match.tournament.apiEnabled,
      game: match.tournament.game,
      season: match.tournament.season,
      roundLabel: meta.label,
      roundShortLabel: meta.shortLabel
    },
    scoring: {
      teamWinPoints: match.tournament.winPoints,
      championPoints: match.tournament.championPoints,
      playerWinPoints: match.tournament.playerWinPoints,
      playerKillPoints: match.tournament.playerKillPoints,
      playerAssistPoints: match.tournament.playerAssistPoints,
      playerDeathPoints: match.tournament.playerDeathPoints,
      playerMvpPoints: match.tournament.playerMvpPoints
    },
    sideDraw,
    teams: { a: teamA, b: teamB },
    maps,
    playerStats: match.playerStats.map((stat) => ({
      mapNumber: stat.mapNumber,
      playerId: stat.playerId,
      nickname: stat.player.nickname,
      externalId: externalByPlayer.get(stat.playerId) ?? null,
      teamId: stat.teamId,
      kills: stat.kills,
      deaths: stat.deaths,
      assists: stat.assists,
      mvp: stat.mvp
    })),
    awards: match.awards.map((award) => ({
      id: award.id,
      amount: award.amount,
      reason: award.reason,
      category: award.category,
      teamId: award.teamId,
      team: award.team,
      playerId: award.playerId,
      player: award.player,
      createdAt: award.createdAt.toISOString()
    })),
    series: {
      mapsWonA,
      mapsWonB,
      reportedMaps: maps.length,
      finished: match.status === 'FINISHED'
    }
  }
}

function assertMatchAccess(match: LoadedMatch, client: IntegrationClient) {
  if (match.tournament.gameId !== client.gameId) {
    throw new IntegrationError('Матч не найден', 404)
  }
  if (!match.tournament.apiEnabled) {
    throw new IntegrationError(
      'Турнир не разрешён для управления через API. Включите интеграцию в настройках турнира.',
      403
    )
  }
}

const summaryInclude = Prisma.validator<Prisma.MatchInclude>()({
  tournament: {
    select: {
      id: true,
      name: true,
      seasonId: true,
      bracketSize: true,
      apiEnabled: true,
      game: { select: { id: true, name: true, slug: true, shortName: true } },
      season: { select: { id: true, number: true, name: true } }
    }
  },
  apiClient: { select: { id: true, name: true } },
  teamA: { select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true } },
  teamB: { select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true } },
  maps: { orderBy: { mapNumber: 'asc' } }
})

type SummaryMatch = Prisma.MatchGetPayload<{ include: typeof summaryInclude }>

function serializeSummary(match: SummaryMatch) {
  const totalRounds = Math.max(1, Math.round(Math.log2(match.tournament.bracketSize)))
  const meta = roundMeta(match.round, totalRounds)
  const maps = match.maps.map((map) => ({
    mapNumber: map.mapNumber,
    mapName: map.mapName,
    scoreA: map.scoreA,
    scoreB: map.scoreB,
    sideA: map.sideA,
    sideB: map.sideB
  }))
  return {
    id: match.id,
    status: match.status,
    round: match.round,
    slot: match.slot,
    roundLabel: meta.label,
    roundShortLabel: meta.shortLabel,
    bestOf: match.bestOf,
    mapsToWin: mapsToWin(match.bestOf),
    scoreA: match.scoreA,
    scoreB: match.scoreB,
    winnerTeamId: match.winnerId,
    scheduledAt: match.scheduledAt?.toISOString() ?? null,
    startedAt: match.startedAt?.toISOString() ?? null,
    finishedAt: match.finishedAt?.toISOString() ?? null,
    lastSeenAt: match.lastSeenAt?.toISOString() ?? null,
    stale: match.status === 'LIVE' && isStale(match.lastSeenAt),
    server: match.apiClient,
    tournament: {
      id: match.tournament.id,
      name: match.tournament.name,
      game: match.tournament.game,
      season: match.tournament.season
    },
    teams: {
      a: match.teamA,
      b: match.teamB
    },
    sideDraw: ensureSideDraw(match.sideDraw, match.bestOf) ?? parseSideDraw(match.sideDraw),
    maps,
    series: {
      mapsWonA: maps.filter((map) => map.scoreA > map.scoreB).length,
      mapsWonB: maps.filter((map) => map.scoreB > map.scoreA).length,
      reportedMaps: maps.length,
      finished: match.status === 'FINISHED'
    }
  }
}

export type IntegrationMatchFilter = 'ready' | 'live' | 'mine' | 'finished' | 'all'

export async function listIntegrationMatches(
  client: IntegrationClient,
  filter: IntegrationMatchFilter = 'ready'
) {
  const where: Prisma.MatchWhereInput = {
    tournament: { gameId: client.gameId, apiEnabled: true },
    isBye: false
  }
  if (filter === 'ready') {
    where.status = 'SCHEDULED'
    where.teamAId = { not: null }
    where.teamBId = { not: null }
  } else if (filter === 'live') {
    where.status = 'LIVE'
  } else if (filter === 'mine') {
    where.status = 'LIVE'
    where.apiClientId = client.id
  } else if (filter === 'finished') {
    where.status = 'FINISHED'
  }
  const matches = await prisma.match.findMany({
    where,
    include: summaryInclude,
    orderBy:
      filter === 'all' || filter === 'finished'
        ? [{ updatedAt: 'desc' }]
        : [{ round: 'asc' }, { slot: 'asc' }, { createdAt: 'asc' }],
    take: 100
  })
  return { matches: matches.map(serializeSummary) }
}

export async function getIntegrationMatch(matchId: string, client: IntegrationClient) {
  const match = await loadIntegrationMatch(matchId)
  if (!match) throw new IntegrationError('Матч не найден', 404)
  assertMatchAccess(match, client)
  return serializeMatch(match)
}

export async function claimIntegrationMatch(matchId: string, client: IntegrationClient) {
  const match = await loadIntegrationMatch(matchId)
  if (!match) throw new IntegrationError('Матч не найден', 404)
  assertMatchAccess(match, client)
  if (match.isBye) {
    throw new IntegrationError('BYE-матч не требует игрового сервера', 409)
  }
  if (!match.teamAId || !match.teamBId) {
    throw new IntegrationError('Матч ещё не готов: не определены обе команды', 409)
  }
  if (match.status === 'FINISHED') {
    throw new IntegrationError('Матч уже завершён', 409)
  }
  if (match.status === 'LIVE') {
    if (match.apiClientId !== client.id) {
      throw new IntegrationError(
        `Матч уже взят другим сервером${match.apiClient ? `: ${match.apiClient.name}` : ''}`,
        409
      )
    }
    await prisma.match.update({
      where: { id: matchId },
      data: { lastSeenAt: new Date() }
    })
    const fresh = await loadIntegrationMatch(matchId)
    return serializeMatch(fresh as LoadedMatch)
  }

  const sideDraw = ensureSideDraw(match.sideDraw, match.bestOf) ?? drawSides(match.bestOf)
  const now = new Date()
  const claimed = await prisma.match.updateMany({
    where: {
      id: matchId,
      status: 'SCHEDULED',
      teamAId: { not: null },
      teamBId: { not: null },
      OR: [{ apiClientId: null }, { apiClientId: client.id }]
    },
    data: {
      status: 'LIVE',
      apiClientId: client.id,
      startedAt: now,
      lastSeenAt: now,
      sideDraw: sideDraw as unknown as Prisma.InputJsonValue
    }
  })
  if (claimed.count === 0) {
    throw new IntegrationError('Матч уже взят другим сервером или завершён', 409)
  }
  if (match.tournament.status === 'DRAFT') {
    await prisma.tournament.update({
      where: { id: match.tournamentId },
      data: { status: 'LIVE' }
    })
  }
  const fresh = await loadIntegrationMatch(matchId)
  return serializeMatch(fresh as LoadedMatch)
}

export async function heartbeatIntegrationMatch(
  matchId: string,
  client: IntegrationClient
) {
  const match = await loadIntegrationMatch(matchId)
  if (!match) throw new IntegrationError('Матч не найден', 404)
  assertMatchAccess(match, client)
  if (match.status !== 'LIVE' || match.apiClientId !== client.id) {
    throw new IntegrationError('Матч не закреплён за этим сервером', 409)
  }
  const now = new Date()
  await prisma.match.update({
    where: { id: matchId },
    data: { lastSeenAt: now }
  })
  return { ok: true, matchId, lastSeenAt: now.toISOString() }
}

export async function releaseIntegrationMatch(
  matchId: string,
  client: IntegrationClient
) {
  const match = await loadIntegrationMatch(matchId)
  if (!match) throw new IntegrationError('Матч не найден', 404)
  assertMatchAccess(match, client)
  if (match.status === 'FINISHED') {
    throw new IntegrationError('Матч уже завершён', 409)
  }
  if (match.apiClientId && match.apiClientId !== client.id) {
    throw new IntegrationError('Матч закреплён за другим сервером', 409)
  }
  if (match.status === 'SCHEDULED') {
    return serializeMatch(match)
  }
  if (match.maps.length > 0) {
    throw new IntegrationError(
      'В матче уже есть сохранённые карты. Освободить его может только администратор.',
      409
    )
  }
  await prisma.match.update({
    where: { id: matchId },
    data: {
      status: 'SCHEDULED',
      apiClientId: null,
      startedAt: null,
      lastSeenAt: null,
      scoreA: null,
      scoreB: null,
      winnerId: null
    }
  })
  const fresh = await loadIntegrationMatch(matchId)
  return serializeMatch(fresh as LoadedMatch)
}

function sameMapPayload(
  match: LoadedMatch,
  mapNumber: number,
  input: IntegrationMapInput,
  sides: { sideA: string; sideB: string }
) {
  const existingMap = match.maps.find((map) => map.mapNumber === mapNumber)
  if (!existingMap) return false
  if (
    existingMap.scoreA !== input.scoreA ||
    existingMap.scoreB !== input.scoreB ||
    (existingMap.mapName ?? null) !== (input.mapName ?? null) ||
    (existingMap.sideA ?? null) !== sides.sideA ||
    (existingMap.sideB ?? null) !== sides.sideB
  ) {
    return false
  }
  const existingStats = match.playerStats.filter((stat) => stat.mapNumber === mapNumber)
  if (existingStats.length !== input.players.length) return false
  const byPlayer = new Map(existingStats.map((stat) => [stat.playerId, stat]))
  const roster = buildMatchRoster(match)
  const seen = new Set<string>()
  try {
    for (const player of input.players) {
      const resolved = resolveRosterPlayer(roster, player)
      if (seen.has(resolved.playerId)) return false
      seen.add(resolved.playerId)
      const stat = byPlayer.get(resolved.playerId)
      if (
        !stat ||
        stat.kills !== player.kills ||
        stat.deaths !== player.deaths ||
        stat.assists !== player.assists ||
        stat.mvp !== player.mvp
      ) {
        return false
      }
    }
  } catch (error) {
    if (error instanceof IntegrationError) return false
    throw error
  }
  return true
}

export async function reportIntegrationMap(
  matchId: string,
  client: IntegrationClient,
  mapNumber: number,
  input: IntegrationMapInput
) {
  if (!Number.isInteger(mapNumber)) {
    throw new IntegrationError('Номер карты должен быть целым числом', 422)
  }
  if (input.scoreA === input.scoreB) {
    throw new IntegrationError('Счёт карты не может быть ничейным', 422)
  }
  if (Boolean(input.sideA) !== Boolean(input.sideB)) {
    throw new IntegrationError('Укажите стороны обеих команд или не указывайте их вовсе', 422)
  }
  if (input.sideA && input.sideB && input.sideA === input.sideB) {
    throw new IntegrationError('Команды не могут играть на одной стороне', 422)
  }
  const match = await loadIntegrationMatch(matchId)
  if (!match) throw new IntegrationError('Матч не найден', 404)
  assertMatchAccess(match, client)

  const bestOf = match.bestOf
  if (mapNumber < 1 || mapNumber > bestOf) {
    throw new IntegrationError(`Номер карты должен быть от 1 до ${bestOf}`, 422)
  }
  const draw = ensureSideDraw(match.sideDraw, bestOf) ?? parseSideDraw(match.sideDraw)
  const drawnSide = draw ? sideDrawForMap(draw, mapNumber) : null
  const sides = {
    sideA: input.sideA ?? drawnSide?.sideA ?? null,
    sideB: input.sideB ?? drawnSide?.sideB ?? null
  }
  if (!sides.sideA || !sides.sideB) {
    throw new IntegrationError(
      'Для этой карты нет жеребьёвки сторон. Укажите sideA и sideB явно.',
      422
    )
  }

  if (match.status === 'FINISHED') {
    if (sameMapPayload(match, mapNumber, input, { sideA: sides.sideA, sideB: sides.sideB })) {
      return serializeMatch(match)
    }
    throw new IntegrationError(
      'Матч уже завершён. Изменить результат через API нельзя — только через админку.',
      409
    )
  }
  if (match.status !== 'LIVE') {
    throw new IntegrationError('Сначала заберите матч через POST /matches/:id/claim', 409)
  }
  if (match.apiClientId !== client.id) {
    throw new IntegrationError('Матч закреплён за другим сервером', 409)
  }
  if (match.isBye || !match.teamAId || !match.teamBId || !match.teamA || !match.teamB) {
    throw new IntegrationError('В матче не определены обе команды', 409)
  }

  const roster = buildMatchRoster(match)
  const seenPlayers = new Set<string>()
  const statRows = input.players.map((player) => {
    const mapped = resolveRosterPlayer(roster, player)
    if (seenPlayers.has(mapped.playerId)) {
      throw new IntegrationError(
        `Игрок ${mapped.nickname} указан в статистике дважды`,
        422
      )
    }
    seenPlayers.add(mapped.playerId)
    return {
      matchId,
      mapNumber,
      playerId: mapped.playerId,
      teamId: mapped.teamId,
      kills: player.kills,
      deaths: player.deaths,
      assists: player.assists,
      mvp: player.mvp
    }
  })

  const nextMaps = [
    ...match.maps
      .filter((map) => map.mapNumber !== mapNumber)
      .map((map) => ({ scoreA: map.scoreA, scoreB: map.scoreB })),
    { scoreA: input.scoreA, scoreB: input.scoreB }
  ]
  const winsA = nextMaps.filter((map) => map.scoreA > map.scoreB).length
  const winsB = nextMaps.filter((map) => map.scoreB > map.scoreA).length
  const winsNeeded = mapsToWin(bestOf)
  if (winsA > winsNeeded || winsB > winsNeeded) {
    throw new IntegrationError(
      `Результат противоречит формату BO${bestOf}: для победы нужно ${winsNeeded} карт`,
      422
    )
  }
  const finished = winsA === winsNeeded || winsB === winsNeeded

  await prisma.$transaction(async (tx) => {
    await tx.matchMap.upsert({
      where: { matchId_mapNumber: { matchId, mapNumber } },
      update: {
        mapName: input.mapName ?? null,
        scoreA: input.scoreA,
        scoreB: input.scoreB,
        sideA: sides.sideA,
        sideB: sides.sideB
      },
      create: {
        matchId,
        mapNumber,
        mapName: input.mapName ?? null,
        scoreA: input.scoreA,
        scoreB: input.scoreB,
        sideA: sides.sideA,
        sideB: sides.sideB
      }
    })
    await tx.matchPlayerStat.deleteMany({ where: { matchId, mapNumber } })
    if (statRows.length > 0) {
      await tx.matchPlayerStat.createMany({ data: statRows })
    }
    await tx.match.update({
      where: { id: matchId },
      data: { lastSeenAt: new Date() }
    })
  })

  await updateMatch(matchId, {
    status: finished ? 'FINISHED' : 'LIVE',
    scoreA: winsA,
    scoreB: winsB
  })

  const fresh = await loadIntegrationMatch(matchId)
  return serializeMatch(fresh as LoadedMatch)
}
