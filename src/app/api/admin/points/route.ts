import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { pointSchema } from '@/lib/schemas'

const defaultReason: Record<string, string> = {
  AWARD: 'Решение судей',
  BONUS: 'Бонус',
  PENALTY: 'Штраф'
}

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const events = await prisma.pointEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      team: { select: { id: true, name: true, tag: true, accentColor: true } },
      player: { select: { id: true, nickname: true, photoUrl: true } }
    }
  })
  return NextResponse.json({ events })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, pointSchema)
  if (parsed.error) return parsed.error
  const input = parsed.data

  try {
    let teamId: string | null = null
    let playerId: string | null = null

    if (input.targetType === 'team') {
      const team = await prisma.team.findUnique({ where: { id: input.targetId } })
      if (!team) return apiError('Команда не найдена', 404)
      teamId = team.id
    } else {
      const player = await prisma.player.findUnique({
        where: { id: input.targetId },
        include: { team: true }
      })
      if (!player) return apiError('Игрок не найден', 404)
      playerId = player.id
      teamId = player.teamId
    }

    const event = await prisma.pointEvent.create({
      data: {
        amount: input.amount,
        category: input.category,
        reason: input.reason || defaultReason[input.category] || 'Решение судей',
        teamId,
        playerId
      },
      include: {
        team: { select: { id: true, name: true, tag: true, accentColor: true } },
        player: { select: { id: true, nickname: true, photoUrl: true } }
      }
    })

    broadcast('points')
    return NextResponse.json({ event }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
