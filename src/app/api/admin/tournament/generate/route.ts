import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { tournamentActionSchema } from '@/lib/schemas'
import { generateBracket, getTournamentPageData } from '@/lib/tournament'

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, tournamentActionSchema)
  if (parsed.error) return parsed.error

  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id: parsed.data.tournamentId },
      select: { id: true, seasonId: true, gameId: true }
    })
    if (!tournament) return apiError('Турнир не найден', 404)

    await generateBracket(tournament.id)
    broadcast('tournament')
    return NextResponse.json(
      await getTournamentPageData({
        seasonId: tournament.seasonId,
        gameId: tournament.gameId
      })
    )
  } catch (error) {
    if (error instanceof Error) return apiError(error.message, 409)
    return serverError(error)
  }
}
