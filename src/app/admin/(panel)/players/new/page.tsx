import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { emptyPlayer, PlayerForm } from '@/components/admin/player-form'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Новый игрок' }

export default async function NewPlayerPage() {
  const [teams, games] = await Promise.all([
    prisma.team.findMany({
      orderBy: [{ seed: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true }
    }),
    prisma.game.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, shortName: true, slug: true }
    })
  ])

  return (
    <>
      <AdminPageHeader
        eyebrow="individual standings // create"
        title="Новый игрок"
        description="Добавьте участника, назначьте команду и загрузите фотографию."
      />
      <PlayerForm initial={emptyPlayer} mode="create" teams={teams} games={games} />
    </>
  )
}
