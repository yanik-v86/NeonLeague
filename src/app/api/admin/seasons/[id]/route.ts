import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { seasonData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { seasonSchema } from '@/lib/schemas'
import { normalizeGameIds, syncSeasonGames } from '@/lib/season-games'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  const parsed = await parseJson(request, seasonSchema)
  if (parsed.error) return parsed.error
  const input = parsed.data
  const gameIds = normalizeGameIds(input.gameIds)

  try {
    const duplicate = await prisma.season.findFirst({
      where: { number: input.number, NOT: { id } }
    })
    if (duplicate) {
      return apiError(`Сезон с номером ${input.number} уже существует`, 409)
    }

    if (gameIds?.length) {
      const found = await prisma.game.count({ where: { id: { in: gameIds } } })
      if (found !== gameIds.length) return apiError('Одна из выбранных игр не найдена', 400)
    }

    // A game can leave the season only while no tournament or point events
    // reference it inside this season.
    if (gameIds) {
      const current = await prisma.seasonGame.findMany({
        where: { seasonId: id },
        select: { gameId: true }
      })
      const kept = new Set(gameIds)
      const removed = current
        .map((item) => item.gameId)
        .filter((gameId) => !kept.has(gameId))

      if (removed.length > 0) {
        const removedGames = await prisma.game.findMany({
          where: { id: { in: removed } },
          select: {
            name: true,
            shortName: true,
            tournaments: { where: { seasonId: id }, select: { id: true }, take: 1 },
            pointEvents: { where: { seasonId: id }, select: { id: true }, take: 1 }
          }
        })
        const blocking = removedGames.filter(
          (game) => game.tournaments.length > 0 || game.pointEvents.length > 0
        )
        if (blocking.length > 0) {
          const names = blocking
            .map((game) => game.shortName || game.name)
            .join(', ')
          return apiError(
            `Нельзя убрать из сезона игры, по которым уже есть турниры или начисления: ${names}. Сначала удалите эти данные.`,
            409
          )
        }
      }
    }

    const season = await prisma.$transaction(async (tx) => {
      if (input.isCurrent) {
        await tx.season.updateMany({ where: { id: { not: id } }, data: { isCurrent: false } })
      }
      const updated = await tx.season.update({ where: { id }, data: seasonData(input) })
      if (gameIds) await syncSeasonGames(tx, id, gameIds)
      return updated
    })

    broadcast('seasons')
    return NextResponse.json({ season })
  } catch (error) {
    return serverError(error)
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    const season = await prisma.season.findUnique({ where: { id } })
    if (!season) return apiError('Сезон не найден', 404)

    const [tournaments, points, total] = await Promise.all([
      prisma.tournament.count({ where: { seasonId: id } }),
      prisma.pointEvent.count({ where: { seasonId: id } }),
      prisma.season.count()
    ])
    if (total <= 1) {
      return apiError('Должен остаться хотя бы один сезон', 409)
    }
    if (tournaments > 0 || points > 0) {
      return apiError('В сезоне есть турниры или начисления. Удалить его нельзя.', 409)
    }
    if (season.isCurrent) {
      return apiError('Назначьте текущим другой сезон, прежде чем удалять этот.', 409)
    }

    await prisma.season.delete({ where: { id } })
    broadcast('seasons')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return serverError(error)
  }
}
