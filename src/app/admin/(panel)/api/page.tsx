import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { ApiClientsManager } from '@/components/admin/api-clients-manager'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'API серверы' }

export default async function AdminApiPage() {
  const [games, clients] = await Promise.all([
    prisma.game.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, shortName: true, slug: true, accentColor: true }
    }),
    prisma.apiClient.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        gameId: true,
        isActive: true,
        lastUsedAt: true,
        createdAt: true,
        game: { select: { id: true, name: true, slug: true, shortName: true, accentColor: true } }
      }
    })
  ])

  return (
    <>
      <AdminPageHeader
        eyebrow="integration // game servers"
        title="Игровые серверы"
        description="API-ключи для подключения игровых серверов. Ключ привязан к одной игре, а доступ к результатам включается отдельно в настройках турнира."
      />
      <ApiClientsManager
        initialClients={clients}
        games={games}
      />
    </>
  )
}
