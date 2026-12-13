import Link from 'next/link'
import type { Metadata } from 'next'
import { Plus } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/page-header'
import { AdminTeamsTable } from '@/components/admin/teams-table'
import { getLeaderboardData } from '@/lib/leaderboard'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Команды' }

export default async function AdminTeamsPage() {
  const data = await getLeaderboardData({ includeAllTeams: true })
  return (
    <>
      <AdminPageHeader
        eyebrow="roster management"
        title="Команды"
        description="Профили, логотипы, обложки, девизы и составы. Все изменения сразу появляются на публичном экране."
        actions={
          <Link href="/admin/teams/new" className="btn-solid">
            <Plus className="h-3.5 w-3.5" />
            Новая команда
          </Link>
        }
      />
      <AdminTeamsTable initialData={data} />
    </>
  )
}
