import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { gameData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { gameSchema } from '@/lib/schemas'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  const parsed = await parseJson(request, gameSchema)
  if (parsed.error) return parsed.error

  try {
    const duplicate = await prisma.game.findFirst({
      where: { slug: parsed.data.slug, NOT: { id } }
    })
    if (duplicate) {
      return apiError(`Игра со слагом ${parsed.data.slug} уже существует`, 409)
    }

    const game = await prisma.game.update({
      where: { id },
      data: gameData(parsed.data)
    })
    broadcast('games')
    return NextResponse.json({ game })
  } catch (error) {
    return serverError(error)
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    const [tournaments, points] = await Promise.all([
      prisma.tournament.count({ where: { gameId: id } }),
      prisma.pointEvent.count({ where: { gameId: id } })
    ])
    if (tournaments > 0) {
      return apiError('У игры есть турниры. Удалите или перенесите их сначала.', 409)
    }
    if (points > 0) {
      return apiError('У игры есть начисления. Удалить игру нельзя.', 409)
    }

    await prisma.game.delete({ where: { id } })
    broadcast('games')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return serverError(error)
  }
}
