import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { serverError } from '@/lib/api'
import { broadcast } from '@/lib/realtime'
import {
  ensureTournament,
  getTournamentData,
  resetBracket
} from '@/lib/tournament'

export async function POST() {
  const guard = await adminGuard()
  if (guard) return guard

  try {
    const tournament = await ensureTournament()
    await resetBracket(tournament.id)
    broadcast('tournament')
    return NextResponse.json({ tournament: await getTournamentData() })
  } catch (error) {
    return serverError(error)
  }
}
