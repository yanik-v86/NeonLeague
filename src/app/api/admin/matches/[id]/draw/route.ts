import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, serverError } from '@/lib/api'
import { drawSides } from '@/lib/match-draw'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'

type Params = { params: Promise<{ id: string }> }

export async function POST(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    const match = await prisma.match.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        isBye: true,
        bestOf: true,
        teamAId: true,
        teamBId: true
      }
    })
    if (!match) return apiError('Матч не найден', 404)
    if (match.status !== 'SCHEDULED') {
      return apiError('Перегенерировать жеребьёвку можно только до начала матча', 409)
    }
    if (match.isBye || !match.teamAId || !match.teamBId) {
      return apiError('Жеребьёвка доступна только для матча с обеими командами', 409)
    }
    const sideDraw = drawSides(match.bestOf)
    await prisma.match.update({
      where: { id },
      data: { sideDraw }
    })
    broadcast('tournament')
    return NextResponse.json({ sideDraw })
  } catch (error) {
    return serverError(error)
  }
}
