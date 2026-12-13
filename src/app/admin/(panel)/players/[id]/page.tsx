import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminPageHeader } from '@/components/admin/page-header'
import { PlayerForm } from '@/components/admin/player-form'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Редактирование игрока' }

export default async function EditPlayerPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [player, teams, totals] = await Promise.all([
    prisma.player.findUnique({ where: { id } }),
    prisma.team.findMany({
      orderBy: [{ seed: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true }
    }),
    prisma.pointEvent.aggregate({
      where: { playerId: id },
      _sum: { amount: true }
    })
  ])
  if (!player) notFound()

  return (
    <>
      <AdminPageHeader
        eyebrow="individual standings // edit"
        title={player.nickname}
        description="Профиль игрока, команда и видимость в индивидуальном зачёте."
      />
      <PlayerForm
        mode="edit"
        currentPoints={totals._sum.amount ?? 0}
        teams={teams}
        initial={{
          id: player.id,
          nickname: player.nickname,
          fullName: player.fullName || '',
          role: player.role || '',
          country: player.country || '',
          photoUrl: player.photoUrl || '',
          teamId: player.teamId || '',
          isActive: player.isActive
        }}
      />
    </>
  )
}
