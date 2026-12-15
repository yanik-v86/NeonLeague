import { NextResponse } from 'next/server'
import { hashApiToken } from '@/lib/api-tokens'
import { prisma } from '@/lib/prisma'

export type ApiClientContext = {
  id: string
  name: string
  gameId: string
  isActive: boolean
  lastUsedAt: Date | null
  game: { id: string; name: string; slug: string; shortName: string | null }
}

type GuardResult =
  | { client: ApiClientContext; error?: never }
  | { client?: never; error: NextResponse }

/**
 * Authenticates a game server by its Bearer token. Keys are bound to a single
 * game; the secret is only ever compared through its SHA-256 hash.
 */
export async function apiClientGuard(request: Request): Promise<GuardResult> {
  const header = request.headers.get('authorization') || ''
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (!match) {
    return {
      error: NextResponse.json(
        { error: 'Укажите заголовок Authorization: Bearer <токен>' },
        { status: 401 }
      )
    }
  }

  const token = match[1].trim()
  const client = await prisma.apiClient.findUnique({
    where: { tokenHash: hashApiToken(token) },
    include: {
      game: { select: { id: true, name: true, slug: true, shortName: true } }
    }
  })
  if (!client || !client.isActive) {
    return {
      error: NextResponse.json(
        { error: 'Недействительный или отозванный API-токен' },
        { status: 401 }
      )
    }
  }

  await prisma.apiClient.update({
    where: { id: client.id },
    data: { lastUsedAt: new Date() }
  })

  return { client }
}
