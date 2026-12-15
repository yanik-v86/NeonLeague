import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { teamData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { teamSchema } from '@/lib/schemas'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const teams = await prisma.team.findMany({
    orderBy: [{ seed: 'asc' }, { createdAt: 'asc' }],
    include: { players: true }
  })
  return NextResponse.json({ teams })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, teamSchema)
  if (parsed.error) return parsed.error

  try {
    const exists = await prisma.team.findFirst({
      where: { tag: parsed.data.tag }
    })
    if (exists) return apiError(`Команда с тегом ${parsed.data.tag} уже существует`, 409)

    if (parsed.data.captainPlayerId) {
      return apiError('Капитан выбирается из состава после создания команды', 400)
    }

    const count = await prisma.team.count()
    const team = await prisma.team.create({
      data: {
        ...teamData(parsed.data),
        captainPlayerId: null,
        seed: parsed.data.seed ?? count + 1
      }
    })
    broadcast('teams')
    return NextResponse.json({ team }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
