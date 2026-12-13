import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { GamesManager } from '@/components/admin/games-manager'
import { ensureDefaultScope } from '@/lib/catalog'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Игры' }

export default async function AdminGamesPage() {
  await ensureDefaultScope()
  const games = await prisma.game.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { tournaments: true, pointEvents: true } } }
  })

  return (
    <>
      <AdminPageHeader
        eyebrow="catalog // disciplines"
        title="Игры и дисциплины"
        description="Справочник игр лиги: название, описание, логотип и обложка. Игра видна в турнирной сетке и участвует в фильтрах зачёта."
      />
      <GamesManager initialGames={games} />
    </>
  )
}
