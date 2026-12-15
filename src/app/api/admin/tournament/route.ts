import { Prisma } from '@prisma/client'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { createTournamentSchema, tournamentSchema } from '@/lib/schemas'
import {
  bestOfForRound,
  createTournament,
  getTournamentPageData,
  recomputeBracket
} from '@/lib/tournament'

export async function GET(request: NextRequest) {
  const guard = await adminGuard()
  if (guard) return guard
  const seasonId = request.nextUrl.searchParams.get('season')
  const gameId = request.nextUrl.searchParams.get('game')
  const page = await getTournamentPageData({ seasonId, gameId })
  return NextResponse.json(page)
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, createTournamentSchema)
  if (parsed.error) return parsed.error

  try {
    const tournament = await createTournament(parsed.data.seasonId, parsed.data.gameId)
    broadcast('tournament')
    return NextResponse.json(
      { tournamentId: tournament.id },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error) return apiError(error.message, 400)
    return serverError(error)
  }
}

export async function PATCH(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, tournamentSchema)
  if (parsed.error) return parsed.error
  const input = parsed.data

  try {
    const tournament = await prisma.tournament.findUnique({ where: { id: input.id } })
    if (!tournament) return apiError('Турнир не найден', 404)

    const matchCount = await prisma.match.count({ where: { tournamentId: input.id } })
    const bracketSize = input.bracketSize ?? tournament.bracketSize

    if (input.bracketSize && input.bracketSize !== tournament.bracketSize && matchCount > 0) {
      return apiError(
        'Сетка уже сформирована. Сбросьте её, чтобы изменить количество команд.',
        409
      )
    }

    const entryIds = input.entries ? input.entries.map((entry) => entry.teamId) : null
    if (input.entries && entryIds) {
      if (input.entries.length < 2) {
        return apiError('В турнире должно быть минимум 2 участника', 400)
      }
      if (input.entries.length > bracketSize) {
        return apiError(
          `Участников больше, чем слотов в сетке (${input.entries.length} из ${bracketSize})`,
          400
        )
      }
      const found = await prisma.team.count({ where: { id: { in: entryIds } } })
      if (found !== new Set(entryIds).size) {
        return apiError('Одна из выбранных команд не найдена', 400)
      }
      if (new Set(entryIds).size !== entryIds.length) {
        return apiError('Команда не может быть добавлена в турнир дважды', 400)
      }
    }

    const scoringChanged = (
      [
        'winPoints',
        'championPoints',
        'playerWinPoints',
        'playerKillPoints',
        'playerAssistPoints',
        'playerDeathPoints',
        'playerMvpPoints'
      ] as const
    ).some((key) => input[key] !== undefined && input[key] !== tournament[key])

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.tournament.update({
        where: { id: input.id },
        data: {
          name: input.name,
          subtitle: input.subtitle || null,
          prizePool: input.prizePool || null,
          status: input.status ?? tournament.status,
          bracketSize,
          winPoints: input.winPoints ?? tournament.winPoints,
          apiEnabled: input.apiEnabled ?? tournament.apiEnabled,
          championPoints: input.championPoints ?? tournament.championPoints,
          playerWinPoints: input.playerWinPoints ?? tournament.playerWinPoints,
          playerKillPoints: input.playerKillPoints ?? tournament.playerKillPoints,
          playerAssistPoints: input.playerAssistPoints ?? tournament.playerAssistPoints,
          playerDeathPoints: input.playerDeathPoints ?? tournament.playerDeathPoints,
          playerMvpPoints: input.playerMvpPoints ?? tournament.playerMvpPoints,
          bestOfByDepth: input.bestOfByDepth
            ? input.bestOfByDepth.join(',')
            : tournament.bestOfByDepth
        }
      })

      // Changing the roster invalidates the bracket: matches and their auto
      // awards are removed so nothing points at teams that left the event.
      if (input.entries) {
        if (matchCount > 0) {
          await tx.pointEvent.deleteMany({ where: { match: { tournamentId: input.id } } })
          await tx.match.deleteMany({ where: { tournamentId: input.id } })
          await tx.tournament.update({
            where: { id: input.id },
            data: { status: 'DRAFT' }
          })
          saved.status = 'DRAFT'
        }
        await tx.tournamentEntry.deleteMany({ where: { tournamentId: input.id } })
        await tx.tournamentEntry.createMany({
          data: input.entries.map((entry, index) => ({
            tournamentId: input.id,
            teamId: entry.teamId,
            seed: index + 1
          }))
        })
      }

      return saved
    })

    // Formats are stored per match, so new tournament defaults only touch
    // matches that have not been played yet. Finished results keep their format.
    if (matchCount > 0 && input.bestOfByDepth !== undefined) {
      const remaining = await prisma.match.count({ where: { tournamentId: updated.id } })
      if (remaining > 0) {
        const totalRounds = Math.max(1, Math.round(Math.log2(updated.bracketSize)))
        const matches = await prisma.match.findMany({
          where: { tournamentId: updated.id, status: { not: 'FINISHED' } },
          select: { id: true, round: true, bestOf: true }
        })
        const pending: { id: string; bestOf: number }[] = []
        for (const match of matches) {
          const target = bestOfForRound(updated.bestOfByDepth, match.round, totalRounds)
          if (target !== match.bestOf) pending.push({ id: match.id, bestOf: target })
        }
        if (pending.length > 0) {
          await prisma.$transaction(
            pending.map((match) =>
              prisma.match.update({
                where: { id: match.id },
                data: { bestOf: match.bestOf, sideDraw: Prisma.DbNull }
              })
            )
          )
        }
      }
    }

    if (matchCount > 0 && (scoringChanged || input.bestOfByDepth !== undefined)) {
      await recomputeBracket(updated.id)
    }

    broadcast('tournament')
    const page = await getTournamentPageData({
      seasonId: updated.seasonId,
      gameId: updated.gameId
    })
    return NextResponse.json(page)
  } catch (error) {
    return serverError(error)
  }
}
