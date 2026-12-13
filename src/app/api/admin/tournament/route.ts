import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { tournamentSchema } from '@/lib/schemas'
import {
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
        winPoints: input.winPoints ?? tournament.winPoints
      }
    })

    if (matchCount > 0 && input.winPoints !== undefined) {
      await recomputeBracket(updated.id)
    }

    broadcast('tournament')
    return NextResponse.json({ tournament: await getTournamentData() })
  } catch (error) {
    return serverError(error)
  }
}
