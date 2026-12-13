import { prisma } from '@/lib/prisma'
import { getSettings } from '@/lib/settings'
import { plural } from '@/lib/utils'
import type {
  BracketRound,
  MatchStatusValue,
  MatchView,
  TournamentData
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

export async function getTournamentData(): Promise<TournamentData | null> {
  const tournament = await prisma.tournament.findFirst({
    orderBy: { createdAt: 'desc' },
    include: {
      matches: {
        orderBy: [{ round: 'asc' }, { slot: 'asc' }],
        include: {
          teamA: {
            select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true }
          },
          teamB: {
            select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true }
          },
          winner: {
            select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true }
          }
        }
      }
    }
  })

  if (!tournament) return null

  const totalRounds = Math.max(1, Math.round(Math.log2(tournament.bracketSize)))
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
    status: tournament.status,
    bracketSize: tournament.bracketSize,
    winPoints: tournament.winPoints,
    bestOfByDepth: tournament.bestOfByDepth,
    totalRounds,
    rounds,
    champion: finalMatch?.status === 'FINISHED' ? finalMatch.winner : null,
    finishedAt:
      finalMatch?.status === 'FINISHED' ? finalMatch.updatedAt.toISOString() : null,
    updatedAt: tournament.updatedAt.toISOString()
  }
}

export async function ensureTournament() {
  const existing = await prisma.tournament.findFirst({
    orderBy: { createdAt: 'desc' }
  })
  if (existing) return existing
  const settings = await getSettings()
  return prisma.tournament.create({
    data: {
      name: settings.eventName,
      subtitle: settings.eventTagline,
      bracketSize: 8,
      winPoints: 3,
      bestOfByDepth: DEFAULT_BEST_OF_BY_DEPTH
    }
  })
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
    where: { id: tournamentId }
  })
  if (!tournament) throw new Error('Турнир не найден')
  if (!validSizes.includes(tournament.bracketSize)) {
    throw new Error('Размер сетки должен быть 2, 4, 8, 16 или 32 команды')
  }

  const teams = await prisma.team.findMany({
    orderBy: [{ seed: 'asc' }, { createdAt: 'asc' }]
  })
  if (teams.length < 2) throw new Error('Для сетки нужно минимум 2 команды')
  if (teams.length > tournament.bracketSize) {
    throw new Error(
      `Команд больше, чем слотов в сетке (${teams.length} из ${tournament.bracketSize}). Увеличьте размер сетки.`
    )
  }

  const size = tournament.bracketSize
  const order = seedOrder(size)
  const totalRounds = Math.round(Math.log2(size))

  // Place teams by their explicit tournament seed. Seeds may have holes after
  // teams are removed, so unseeded / out-of-range teams fill the free slots.
  const seedMap = new Map<number, (typeof teams)[number]>()
  const unseeded: typeof teams = []
  for (const team of teams) {
    if (
      typeof team.seed === 'number' &&
      team.seed >= 1 &&
      team.seed <= size &&
      !seedMap.has(team.seed)
    ) {
      seedMap.set(team.seed, team)
    } else {
      unseeded.push(team)
    }
  }
  let fill = 1
  for (const team of unseeded) {
    while (seedMap.has(fill)) fill += 1
    if (fill > size) break
    seedMap.set(fill, team)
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
          teamAId: first?.id,
          teamBId: second?.id,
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
              isBye: false
            }
          })
          next.teamAId = teamAId
          next.teamBId = teamBId
          next.scoreA = null
          next.scoreB = null
          next.winnerId = null
          next.status = 'SCHEDULED'
          next.isBye = false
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

    // Keep tournament points in sync with finished matches.
    const freshMatches = await tx.match.findMany({
      where: { tournamentId }
    })
    for (const match of freshMatches) {
      const existingAward = await tx.pointEvent.findUnique({
        where: { matchId: match.id }
      })
      const eligible =
        match.status === 'FINISHED' &&
        Boolean(match.winnerId) &&
        !match.isBye &&
        tournament.winPoints > 0

      if (eligible) {
        const meta = roundMeta(match.round, totalRounds)
        const data = {
          amount: tournament.winPoints,
          category: 'MATCH',
          reason: `Победа · ${meta.label}`,
          teamId: match.winnerId,
          playerId: null
        }
        if (existingAward) {
          await tx.pointEvent.update({
            where: { id: existingAward.id },
            data
          })
        } else {
          await tx.pointEvent.create({
            data: { ...data, matchId: match.id }
          })
        }
      } else if (existingAward) {
        await tx.pointEvent.delete({ where: { id: existingAward.id } })
      }
    }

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
  return getTournamentData()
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
