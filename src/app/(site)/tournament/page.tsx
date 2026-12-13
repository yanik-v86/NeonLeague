import type { Metadata } from 'next'
import { TournamentScreen } from '@/components/tournament-screen'
import { getSettings } from '@/lib/settings'
import { getTournamentData } from '@/lib/tournament'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Турнирная сетка'
}

export default async function TournamentPage() {
  const [tournament, settings] = await Promise.all([getTournamentData(), getSettings()])
  return <TournamentScreen initialData={tournament} settings={settings} />
}
