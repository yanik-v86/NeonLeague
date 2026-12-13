import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { emptyTeam, TeamForm } from '@/components/admin/team-form'
import { getCurrentSeasonNumber } from '@/lib/catalog'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Новая команда' }

export default async function NewTeamPage() {
  const seasonNumber = await getCurrentSeasonNumber()

  return (
    <>
      <AdminPageHeader
        eyebrow="roster management // create"
        title="Новая команда"
        description="Заполните профиль: название, тег, девиз, описание, логотип и обложку."
      />
      <TeamForm initial={emptyTeam} mode="create" seasonNumber={seasonNumber} />
    </>
  )
}
