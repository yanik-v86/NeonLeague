import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getTournamentPageData } from '@/lib/tournament'
import { serverError } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const seasonId = request.nextUrl.searchParams.get('season')
    const gameId = request.nextUrl.searchParams.get('game')
    const data = await getTournamentPageData({ seasonId, gameId })
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'no-store, max-age=0' }
    })
  } catch (error) {
    return serverError(error)
  }
}
