import type { Prisma, PrismaClient } from '@prisma/client'

export type PlayerAccountEntry = { gameId: string; externalId: string }

export function normalizePlayerAccounts(entries: PlayerAccountEntry[] | undefined) {
  if (!entries) return { accounts: null as Map<string, string> | null, duplicateGameId: null as string | null }
  const accounts = new Map<string, string>()
  for (const entry of entries) {
    const gameId = entry.gameId.trim()
    if (!gameId) continue
    if (accounts.has(gameId)) return { accounts: null, duplicateGameId: gameId }
    accounts.set(gameId, entry.externalId.trim())
  }
  return { accounts, duplicateGameId: null }
}

export async function validatePlayerAccounts(
  client: Prisma.TransactionClient | PrismaClient,
  accounts: Map<string, string>,
  playerId: string | null
) {
  const gameIds = [...accounts.keys()]
  if (gameIds.length > 0) {
    const found = await client.game.count({ where: { id: { in: gameIds } } })
    if (found !== gameIds.length) return 'Одна из выбранных игр не найдена'
  }
  for (const [gameId, externalId] of accounts) {
    if (!externalId) continue
    const existing = await client.playerAccount.findUnique({
      where: { gameId_externalId: { gameId, externalId } },
      include: { player: { select: { id: true, nickname: true } } }
    })
    if (existing && existing.playerId !== playerId) {
      return `Игровой ID ${externalId} уже привязан к игроку ${existing.player.nickname}`
    }
  }
  return null
}

export async function syncPlayerAccounts(
  tx: Prisma.TransactionClient,
  playerId: string,
  accounts: Map<string, string>
) {
  const gameIds = [...accounts.keys()]
  for (const [gameId, externalId] of accounts) {
    if (externalId) {
      await tx.playerAccount.upsert({
        where: { playerId_gameId: { playerId, gameId } },
        update: { externalId },
        create: { playerId, gameId, externalId }
      })
    } else {
      await tx.playerAccount.deleteMany({ where: { playerId, gameId } })
    }
  }
  if (gameIds.length > 0) {
    await tx.playerAccount.deleteMany({
      where: { playerId, gameId: { notIn: gameIds } }
    })
  } else {
    await tx.playerAccount.deleteMany({ where: { playerId } })
  }
}
