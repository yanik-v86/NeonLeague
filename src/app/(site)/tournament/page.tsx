import type { Metadata } from 'next'
import { TournamentScreen } from '@/components/tournament-screen'
import { getSettings } from '@/lib/settings'
import { getTournamentPageData } from '@/lib/tournament'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Турнирная сетка'
}

export default async function TournamentPage({
  searchParams
}: {
  searchParams: Promise<{ season?: string; game?: string }>
}) {
  const params = await searchParams
  const [page, settings] = await Promise.all([
    getTournamentPageData({ seasonId: params.season, gameId: params.game }),
    getSettings()
  ])
  return (
    <TournamentScreen
      initialTournament={page.tournament}
      scope={page.scope}
      settings={settings}
    />
  )
}
