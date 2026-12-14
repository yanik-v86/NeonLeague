import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { seasonData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { seasonSchema } from '@/lib/schemas'
import { normalizeGameIds, syncSeasonGames } from '@/lib/season-games'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const seasons = await prisma.season.findMany({
    orderBy: { number: 'desc' },
    include: {
      games: { select: { gameId: true } },
      _count: { select: { tournaments: true, pointEvents: true } }
    }
  })
  return NextResponse.json({
    seasons: seasons.map(({ games, ...season }) => ({
      ...season,
      gameIds: games.map((item) => item.gameId)
    }))
  })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, seasonSchema)
  if (parsed.error) return parsed.error
  const input = parsed.data
  const gameIds = normalizeGameIds(input.gameIds)

  try {
    const exists = await prisma.season.findUnique({ where: { number: input.number } })
    if (exists) return apiError(`Сезон с номером ${input.number} уже существует`, 409)

    if (gameIds?.length) {
      const found = await prisma.game.count({ where: { id: { in: gameIds } } })
      if (found !== gameIds.length) return apiError('Одна из выбранных игр не найдена', 400)
    }

    const season = await prisma.$transaction(async (tx) => {
      if (input.isCurrent) {
        await tx.season.updateMany({ data: { isCurrent: false } })
      }
      const created = await tx.season.create({ data: seasonData(input) })
      if (gameIds?.length) await syncSeasonGames(tx, created.id, gameIds)
      return created
    })

    broadcast('seasons')
    return NextResponse.json({ season }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
