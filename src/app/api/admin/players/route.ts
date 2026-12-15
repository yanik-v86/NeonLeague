import { Prisma } from '@prisma/client'
import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { playerData } from '@/lib/admin-data'
import {
  normalizePlayerAccounts,
  syncPlayerAccounts,
  validatePlayerAccounts
} from '@/lib/player-accounts'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { playerSchema } from '@/lib/schemas'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const players = await prisma.player.findMany({
    orderBy: [{ nickname: 'asc' }],
    include: {
      team: { select: { id: true, name: true, tag: true, accentColor: true } },
      accounts: true
    }
  })
  return NextResponse.json({ players })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, playerSchema)
  if (parsed.error) return parsed.error

  try {
    if (parsed.data.teamId) {
      const team = await prisma.team.findUnique({ where: { id: parsed.data.teamId } })
      if (!team) return apiError('Команда не найдена', 404)
    }
    const normalized = normalizePlayerAccounts(parsed.data.accounts)
    if (normalized.duplicateGameId) {
      return apiError('Игра указана в игровых аккаунтах дважды', 422)
    }
    if (normalized.accounts) {
      const accountError = await validatePlayerAccounts(
        prisma,
        normalized.accounts,
        null
      )
      if (accountError) return apiError(accountError, 409)
    }

    const player = await prisma.$transaction(async (tx) => {
      const created = await tx.player.create({ data: playerData(parsed.data) })
      if (normalized.accounts) {
        await syncPlayerAccounts(tx, created.id, normalized.accounts)
      }
      return tx.player.findUniqueOrThrow({
        where: { id: created.id },
        include: { accounts: true }
      })
    })
    broadcast('players')
    return NextResponse.json({ player }, { status: 201 })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return apiError('Игровой ID уже привязан к другому игроку', 409)
    }
    return serverError(error)
  }
}
