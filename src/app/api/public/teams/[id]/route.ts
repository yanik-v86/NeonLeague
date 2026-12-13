import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { apiError, serverError } from '@/lib/api'
import { getLeaderboardData } from '@/lib/leaderboard'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const seasonId = request.nextUrl.searchParams.get('season')
    const gameId = request.nextUrl.searchParams.get('game')
    const data = await getLeaderboardData({ seasonId, gameId })
    const team = data.teams.find((item) => item.id === id) ?? null
    if (!team) return apiError('Команда не найдена', 404)
    return NextResponse.json(
      { team },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    return serverError(error)
  }
}
