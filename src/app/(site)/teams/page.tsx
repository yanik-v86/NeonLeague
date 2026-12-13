import type { Metadata } from 'next'
import { TeamsGrid } from '@/components/teams-grid'
import { getLeaderboardData } from '@/lib/leaderboard'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Команды'
}

export default async function TeamsPage() {
  const data = await getLeaderboardData()
  return <TeamsGrid initialData={data} />
}
