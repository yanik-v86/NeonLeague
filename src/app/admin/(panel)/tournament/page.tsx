import Link from 'next/link'
import type { Metadata } from 'next'
import { ExternalLink } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/page-header'
import { TournamentManager } from '@/components/admin/tournament-manager'
import { prisma } from '@/lib/prisma'
import { ensureTournament, getTournamentData } from '@/lib/tournament'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Турнир' }

export default async function AdminTournamentPage() {
  await ensureTournament()
  const [tournament, teams] = await Promise.all([
    getTournamentData(),
    prisma.team.findMany({
      orderBy: [{ seed: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        name: true,
        tag: true,
        logoUrl: true,
        accentColor: true,
        seed: true
      }
    })
  ])

  return (
    <>
      <AdminPageHeader
        eyebrow="playoff control"
        title="Турнирная сетка"
        description="Сформируйте сетку, назначайте результаты матчей и следите за движением команд до финала."
        actions={
          <Link href="/tournament" target="_blank" className="btn-ghost">
            <ExternalLink className="h-3.5 w-3.5" />
            Публичная сетка
          </Link>
        }
      />
      <TournamentManager initialTournament={tournament} teams={teams} />
    </>
  )
}
