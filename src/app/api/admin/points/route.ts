import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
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

export async function GET(request: NextRequest) {
  const guard = await adminGuard()
  if (guard) return guard
  const seasonId = request.nextUrl.searchParams.get('season')
  const gameId = request.nextUrl.searchParams.get('game')

  const events = await prisma.pointEvent.findMany({
    where: {
      ...(seasonId ? { seasonId } : {}),
      ...(gameId ? { gameId } : {})
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      team: { select: { id: true, name: true, tag: true, accentColor: true } },
      player: { select: { id: true, nickname: true, photoUrl: true } },
      game: { select: { id: true, name: true, shortName: true, accentColor: true } }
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

    const season = input.seasonId
      ? await prisma.season.findUnique({ where: { id: input.seasonId } })
      : await prisma.season.findFirst({
          where: { isCurrent: true },
          orderBy: { number: 'desc' }
        }) ?? (await prisma.season.findFirst({ orderBy: { number: 'desc' } }))
    if (!season) {
      return input.seasonId
        ? apiError('Сезон не найден', 404)
        : apiError('Сначала создайте сезон в админке', 409)
    }

    if (input.gameId) {
      const game = await prisma.game.findUnique({ where: { id: input.gameId } })
      if (!game) return apiError('Игра не найдена', 404)

      const seasonGames = await prisma.seasonGame.count({ where: { seasonId: season.id } })
      if (seasonGames > 0) {
        const assigned = await prisma.seasonGame.findUnique({
          where: { seasonId_gameId: { seasonId: season.id, gameId: input.gameId } },
          select: { seasonId: true }
        })
        if (!assigned) return apiError('Эта игра не входит в выбранный сезон', 400)
      }
    }

    const event = await prisma.pointEvent.create({
      data: {
        amount: input.amount,
        category: input.category,
        reason: input.reason || defaultReason[input.category] || 'Решение судей',
        seasonId: season.id,
        gameId: input.gameId || null,
        teamId,
        playerId
      },
      include: {
        team: { select: { id: true, name: true, tag: true, accentColor: true } },
        player: { select: { id: true, nickname: true, photoUrl: true } },
        game: { select: { id: true, name: true, shortName: true, accentColor: true } }
      }
    })

    broadcast('points')
    return NextResponse.json({ event }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
