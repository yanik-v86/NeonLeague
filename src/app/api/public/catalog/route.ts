import { NextResponse } from 'next/server'
import { getGames, getSeasons } from '@/lib/catalog'
import { serverError } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [games, seasons] = await Promise.all([getGames(), getSeasons()])
    return NextResponse.json({ games, seasons }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' }
    })
  } catch (error) {
    return serverError(error)
  }
}
