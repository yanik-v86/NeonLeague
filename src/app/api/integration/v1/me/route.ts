import { NextResponse } from 'next/server'
import { apiClientGuard } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const auth = await apiClientGuard(request)
  if (auth.error) return auth.error
  const client = auth.client
  return NextResponse.json({
    client: {
      id: client.id,
      name: client.name,
      gameId: client.gameId,
      game: client.game,
      lastUsedAt: new Date().toISOString()
    }
  })
}
