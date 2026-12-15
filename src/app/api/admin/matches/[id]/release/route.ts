import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { recomputeBracket } from '@/lib/tournament'

type Params = { params: Promise<{ id: string }> }

export async function POST(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    const match = await prisma.match.findUnique({
      where: { id },
      select: { id: true, tournamentId: true, status: true, apiClientId: true }
    })
    if (!match) return apiError('Матч не найден', 404)
    if (match.status === 'FINISHED') {
      return apiError('Матч уже завершён. Сначала измените его результат вручную.', 409)
    }
    if (!match.apiClientId && match.status === 'SCHEDULED') {
      return apiError('Матч не закреплён за игровым сервером', 409)
    }

    await prisma.match.update({
      where: { id },
      data: {
        status: 'SCHEDULED',
        apiClientId: null,
        startedAt: null,
        finishedAt: null,
        lastSeenAt: null,
        scoreA: null,
        scoreB: null,
        winnerId: null,
        isBye: false
      }
    })
    await recomputeBracket(match.tournamentId)
    broadcast('tournament')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return serverError(error)
  }
}
