import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminPageHeader } from '@/components/admin/page-header'
import { TeamForm } from '@/components/admin/team-form'
import { getCurrentSeasonNumber } from '@/lib/catalog'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Редактирование команды' }

export default async function EditTeamPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [team, seasonNumber] = await Promise.all([
    prisma.team.findUnique({ where: { id } }),
    getCurrentSeasonNumber()
  ])
  if (!team) notFound()

  return (
    <>
      <AdminPageHeader
        eyebrow="roster management // edit"
        title={team.name}
        description="Обновите публичный профиль команды. Изменения мгновенно попадут на экраны."
      />
      <TeamForm
        mode="edit"
        seasonNumber={seasonNumber}
        initial={{
          id: team.id,
          name: team.name,
          tag: team.tag,
          city: team.city || '',
          motto: team.motto || '',
          description: team.description || '',
          logoUrl: team.logoUrl || '',
          coverUrl: team.coverUrl || '',
          accentColor: team.accentColor,
          captain: team.captain || '',
          seed: team.seed ? String(team.seed) : ''
        }}
      />
    </>
  )
}
