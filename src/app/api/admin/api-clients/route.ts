import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { generateApiToken, hashApiToken } from '@/lib/api-tokens'
import { prisma } from '@/lib/prisma'
import { apiClientSchema } from '@/lib/schemas'

const clientSelect = {
  id: true,
  name: true,
  gameId: true,
  isActive: true,
  lastUsedAt: true,
  createdAt: true,
  game: { select: { id: true, name: true, slug: true, shortName: true, accentColor: true } }
} as const

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const clients = await prisma.apiClient.findMany({
    select: clientSelect,
    orderBy: { createdAt: 'desc' }
  })
  return NextResponse.json({ clients })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, apiClientSchema)
  if (parsed.error) return parsed.error

  try {
    const game = await prisma.game.findUnique({
      where: { id: parsed.data.gameId },
      select: { id: true }
    })
    if (!game) return apiError('Игра не найдена', 404)

    const token = generateApiToken()
    const client = await prisma.apiClient.create({
      data: {
        name: parsed.data.name,
        gameId: game.id,
        tokenHash: hashApiToken(token)
      },
      select: clientSelect
    })
    // The plaintext token is returned exactly once and never stored.
    return NextResponse.json({ client, token }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
