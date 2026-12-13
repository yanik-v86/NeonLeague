import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { SeasonsManager } from '@/components/admin/seasons-manager'
import { ensureDefaultScope, serializeSeason } from '@/lib/catalog'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Сезоны' }

export default async function AdminSeasonsPage() {
  await ensureDefaultScope()
  const seasons = await prisma.season.findMany({
    orderBy: { number: 'desc' },
    include: { _count: { select: { tournaments: true, pointEvents: true } } }
  })

  return (
    <>
      <AdminPageHeader
        eyebrow="catalog // seasons"
        title="Сезоны"
        description="Каждый сезон хранит свой зачёт и турниры по разным играм. Текущий сезон открывается на сайте по умолчанию, завершённые остаются в архиве."
      />
      <SeasonsManager
        initialSeasons={seasons.map(({ _count, ...season }) => ({
          ...serializeSeason(season),
          _count
        }))}
      />
    </>
  )
}
