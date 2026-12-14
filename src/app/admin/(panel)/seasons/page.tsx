import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { SeasonsManager } from '@/components/admin/seasons-manager'
import { ensureDefaultScope, serializeSeason } from '@/lib/catalog'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Сезоны' }

export default async function AdminSeasonsPage() {
  await ensureDefaultScope()
  const [seasons, games] = await Promise.all([
    prisma.season.findMany({
      orderBy: { number: 'desc' },
      include: {
        games: { select: { gameId: true } },
        _count: { select: { tournaments: true, pointEvents: true } }
      }
    }),
    prisma.game.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, shortName: true, accentColor: true, isActive: true }
    })
  ])

  return (
    <>
      <AdminPageHeader
        eyebrow="catalog // seasons"
        title="Сезоны"
        description="Каждый сезон хранит свой зачёт, турниры и набор игр. Текущий сезон открывается на сайте по умолчанию, завершённые остаются в архиве."
      />
      <SeasonsManager
        initialSeasons={seasons.map(({ _count, games: seasonGames, ...season }) => ({
          ...serializeSeason(season),
          gameIds: seasonGames.map((item) => item.gameId),
          _count
        }))}
        games={games}
      />
    </>
  )
}
