import { NextResponse } from 'next/server'
import { getTournamentData } from '@/lib/tournament'
import { serverError } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getTournamentData()
    return NextResponse.json({ tournament: data }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' }
    })
  } catch (error) {
    return serverError(error)
  }
}
