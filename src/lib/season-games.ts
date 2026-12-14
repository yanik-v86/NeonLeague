import type { Prisma } from '@prisma/client'

export function normalizeGameIds(gameIds: string[] | undefined) {
  return gameIds ? Array.from(new Set(gameIds)) : undefined
}

/** Replaces the games configured for a season inside an existing transaction. */
export async function syncSeasonGames(
  tx: Prisma.TransactionClient,
  seasonId: string,
  gameIds: string[]
) {
  if (gameIds.length > 0) {
    await tx.seasonGame.deleteMany({ where: { seasonId, gameId: { notIn: gameIds } } })
    await tx.seasonGame.createMany({
      data: gameIds.map((gameId) => ({ seasonId, gameId })),
      skipDuplicates: true
    })
  } else {
    await tx.seasonGame.deleteMany({ where: { seasonId } })
  }
}
