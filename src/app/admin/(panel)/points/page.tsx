import Link from 'next/link'
import type { Metadata } from 'next'
import { UserRound } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/page-header'
import {
  PointsManager,
  type AdminPointEvent
} from '@/components/admin/points-manager'
import { ensureDefaultScope } from '@/lib/catalog'
import { getLeaderboardData } from '@/lib/leaderboard'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Баллы и зачёт' }

export default async function AdminPointsPage() {
  await ensureDefaultScope()
  const leaderboard = await getLeaderboardData()
  const seasonId = leaderboard.scope.season?.id

  const events = await prisma.pointEvent.findMany({
    where: seasonId ? { seasonId } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      team: { select: { id: true, name: true, tag: true, logoUrl: true, accentColor: true } },
      player: {
        select: { id: true, nickname: true, fullName: true, role: true, photoUrl: true }
      },
      game: { select: { id: true, name: true, shortName: true, accentColor: true } }
    }
  })

  const initialEvents: AdminPointEvent[] = events.map((event) => ({
    id: event.id,
    amount: event.amount,
    reason: event.reason,
    category: event.category,
    createdAt: event.createdAt.toISOString(),
    team: event.team,
    player: event.player,
    game: event.game,
    matchId: event.matchId
  }))

  return (
    <>
      <AdminPageHeader
        eyebrow="scoring engine"
        title="Баллы и зачёт"
        description="Начисляйте баллы в разрезе сезона и игры, отменяйте операции и следите за живыми суммами. Каждое изменение сразу отражается на экранах."
        actions={
          <>
            <Link href="/admin/players/new" className="btn-ghost">
              <UserRound className="h-3.5 w-3.5" />
              Новый игрок
            </Link>
            <Link href="/admin/tournament" className="btn-primary">
              Турнирные баллы
            </Link>
          </>
        }
      />
      <PointsManager initialLeaderboard={leaderboard} initialEvents={initialEvents} />
    </>
  )
}
