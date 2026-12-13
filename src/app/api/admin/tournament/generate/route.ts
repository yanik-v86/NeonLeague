import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, serverError } from '@/lib/api'
import { broadcast } from '@/lib/realtime'
import {
  ensureTournament,
  generateBracket,
  getTournamentData
} from '@/lib/tournament'

export async function POST() {
  const guard = await adminGuard()
  if (guard) return guard

  try {
    const tournament = await ensureTournament()
    await generateBracket(tournament.id)
    broadcast('tournament')
    return NextResponse.json({ tournament: await getTournamentData() })
  } catch (error) {
    if (error instanceof Error) return apiError(error.message, 409)
    return serverError(error)
  }
}
