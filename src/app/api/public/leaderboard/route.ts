import { NextResponse } from 'next/server'
import { getLeaderboardData } from '@/lib/leaderboard'
import { serverError } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getLeaderboardData()
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'no-store, max-age=0' }
    })
  } catch (error) {
    return serverError(error)
  }
}
