import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { gameData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { gameSchema } from '@/lib/schemas'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const games = await prisma.game.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { tournaments: true, pointEvents: true } } }
  })
  return NextResponse.json({ games })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, gameSchema)
  if (parsed.error) return parsed.error

  try {
    const exists = await prisma.game.findUnique({ where: { slug: parsed.data.slug } })
    if (exists) return apiError(`Игра со слагом ${parsed.data.slug} уже существует`, 409)

    const game = await prisma.game.create({ data: gameData(parsed.data) })
    broadcast('games')
    return NextResponse.json({ game }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
