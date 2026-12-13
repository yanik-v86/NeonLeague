import type { Metadata } from 'next'
import { LeaderboardScreen } from '@/components/leaderboard-screen'
import { getLeaderboardData } from '@/lib/leaderboard'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Лидерборд'
}

export default async function LeaderboardPage({
  searchParams
}: {
  searchParams: Promise<{ season?: string; game?: string }>
}) {
  const params = await searchParams
  const [data, settings] = await Promise.all([
    getLeaderboardData({ seasonId: params.season, gameId: params.game }),
    getSettings()
  ])
  return <LeaderboardScreen initialData={data} settings={settings} />
}
