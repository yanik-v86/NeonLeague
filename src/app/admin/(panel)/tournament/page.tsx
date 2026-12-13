import Link from 'next/link'
import type { Metadata } from 'next'
import { ExternalLink } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/page-header'
import { TournamentManager } from '@/components/admin/tournament-manager'
import { ensureDefaultScope } from '@/lib/catalog'
import { prisma } from '@/lib/prisma'
import { getTournamentPageData } from '@/lib/tournament'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Турнир' }

export default async function AdminTournamentPage({
  searchParams
}: {
  searchParams: Promise<{ season?: string; game?: string }>
}) {
  const params = await searchParams
  await ensureDefaultScope()

  const [page, teams] = await Promise.all([
    getTournamentPageData({ seasonId: params.season, gameId: params.game }),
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

  const query = new URLSearchParams()
  if (page.scope.season) query.set('season', page.scope.season.id)
  if (page.scope.game) query.set('game', page.scope.game.id)
  const publicHref = query.size ? `/tournament?${query.toString()}` : '/tournament'

  return (
    <>
      <AdminPageHeader
        eyebrow="playoff control"
        title="Турнирная сетка"
        description="Выберите сезон и игру, отметьте участников, сформируйте сетку и назначайте результаты матчей."
        actions={
          <Link href={publicHref} target="_blank" className="btn-ghost">
            <ExternalLink className="h-3.5 w-3.5" />
            Публичная сетка
          </Link>
        }
      />
      <TournamentManager
        initialTournament={page.tournament}
        scope={page.scope}
        teams={teams}
      />
    </>
  )
}
