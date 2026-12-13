import Link from 'next/link'
import type { Metadata } from 'next'
import { Plus } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/page-header'
import {
  AdminPlayersTable,
  type AdminPlayerRow
} from '@/components/admin/players-table'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Игроки' }

export default async function AdminPlayersPage() {
  const [players, totals] = await Promise.all([
    prisma.player.findMany({
      orderBy: [{ nickname: 'asc' }],
      include: {
        team: {
          select: {
            id: true,
            name: true,
            tag: true,
            logoUrl: true,
            accentColor: true
          }
        }
      }
    }),
    prisma.pointEvent.groupBy({
      by: ['playerId'],
      _sum: { amount: true },
      where: { playerId: { not: null } }
    })
  ])
  const totalMap = new Map(totals.map((row) => [row.playerId, row._sum.amount ?? 0]))
  const rows: AdminPlayerRow[] = players.map((player) => ({
    id: player.id,
    nickname: player.nickname,
    fullName: player.fullName,
    role: player.role,
    country: player.country,
    photoUrl: player.photoUrl,
    isActive: player.isActive,
    total: totalMap.get(player.id) ?? 0,
    team: player.team
  }))

  return (
    <>
      <AdminPageHeader
        eyebrow="individual standings"
        title="Игроки"
        description="Составы команд и участники индивидуального зачёта. Баллы начисляются отдельно на странице зачёта."
        actions={
          <Link href="/admin/players/new" className="btn-solid">
            <Plus className="h-3.5 w-3.5" />
            Новый игрок
          </Link>
        }
      />
      <AdminPlayersTable initialPlayers={rows} />
    </>
  )
}
