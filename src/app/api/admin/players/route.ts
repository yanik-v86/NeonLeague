import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { playerData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { playerSchema } from '@/lib/schemas'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const players = await prisma.player.findMany({
    orderBy: [{ nickname: 'asc' }],
    include: {
      team: { select: { id: true, name: true, tag: true, accentColor: true } }
    }
  })
  return NextResponse.json({ players })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, playerSchema)
  if (parsed.error) return parsed.error

  try {
    if (parsed.data.teamId) {
      const team = await prisma.team.findUnique({ where: { id: parsed.data.teamId } })
      if (!team) return apiError('Команда не найдена', 404)
    }
    const player = await prisma.player.create({ data: playerData(parsed.data) })
    broadcast('players')
    return NextResponse.json({ player }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
