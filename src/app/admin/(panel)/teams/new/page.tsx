import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { emptyTeam, TeamForm } from '@/components/admin/team-form'

export const metadata: Metadata = { title: 'Новая команда' }

export default function NewTeamPage() {
  return (
    <>
      <AdminPageHeader
        eyebrow="roster management // create"
        title="Новая команда"
        description="Заполните профиль: название, тег, девиз, описание, логотип и обложку."
      />
      <TeamForm initial={emptyTeam} mode="create" />
    </>
  )
}
