import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { tournamentSchema } from '@/lib/schemas'
import {
  bestOfForRound,
  ensureTournament,
  getTournamentData,
  recomputeBracket
} from '@/lib/tournament'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const tournament = await ensureTournament()
  return NextResponse.json({ tournament: await getTournamentData(), id: tournament.id })
}

export async function PATCH(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, tournamentSchema)
  if (parsed.error) return parsed.error
  const input = parsed.data

  try {
    const tournament = await ensureTournament()
    const matchCount = await prisma.match.count({
      where: { tournamentId: tournament.id }
    })

    if (
      input.bracketSize &&
      input.bracketSize !== tournament.bracketSize &&
      matchCount > 0
    ) {
      return apiError(
        'Сетка уже сформирована. Сбросьте её, чтобы изменить количество команд.',
        409
      )
    }

    const updated = await prisma.tournament.update({
      where: { id: tournament.id },
      data: {
        name: input.name,
        subtitle: input.subtitle || null,
        status: input.status ?? tournament.status,
        bracketSize: input.bracketSize ?? tournament.bracketSize,
        winPoints: input.winPoints ?? tournament.winPoints,
        bestOfByDepth: input.bestOfByDepth
          ? input.bestOfByDepth.join(',')
          : tournament.bestOfByDepth
      }
    })

    if (matchCount > 0 && input.winPoints !== undefined) {
      await recomputeBracket(updated.id)
    }

    // Formats are stored per match, so new tournament defaults only touch
    // matches that have not been played yet. Finished results keep their format.
    if (matchCount > 0 && input.bestOfByDepth !== undefined) {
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
            prisma.match.update({ where: { id: match.id }, data: { bestOf: match.bestOf } })
          )
        )
      }
    }

    broadcast('tournament')
    return NextResponse.json({ tournament: await getTournamentData() })
  } catch (error) {
    return serverError(error)
  }
}
