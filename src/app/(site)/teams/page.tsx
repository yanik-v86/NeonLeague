import type { Metadata } from 'next'
import { TeamsGrid } from '@/components/teams-grid'
import { getLeaderboardData } from '@/lib/leaderboard'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Команды'
}

export default async function TeamsPage() {
  // The archive lists every team in the league, not only current participants.
  const data = await getLeaderboardData({ includeAllTeams: true })
  return <TeamsGrid initialData={data} />
}
