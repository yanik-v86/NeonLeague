import type { Metadata } from 'next'
import { LeaderboardScreen } from '@/components/leaderboard-screen'
import { getLeaderboardData } from '@/lib/leaderboard'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Лидерборд'
}

export default async function LeaderboardPage() {
  const [data, settings] = await Promise.all([getLeaderboardData(), getSettings()])
  return <LeaderboardScreen initialData={data} settings={settings} />
}
