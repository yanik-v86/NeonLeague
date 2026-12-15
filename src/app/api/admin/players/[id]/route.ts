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

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  const parsed = await parseJson(request, playerSchema)
  if (parsed.error) return parsed.error

  try {
    const existing = await prisma.player.findUnique({
      where: { id },
      select: { id: true, teamId: true }
    })
    if (!existing) return apiError('Игрок не найден', 404)
    if (parsed.data.teamId) {
      const team = await prisma.team.findUnique({ where: { id: parsed.data.teamId } })
      if (!team) return apiError('Команда не найдена', 404)
    }
    const normalized = normalizePlayerAccounts(parsed.data.accounts)
    if (normalized.duplicateGameId) {
      return apiError('Игра указана в игровых аккаунтах дважды', 422)
    }
    if (normalized.accounts) {
      const accountError = await validatePlayerAccounts(prisma, normalized.accounts, id)
      if (accountError) return apiError(accountError, 409)
    }

    const player = await prisma.$transaction(async (tx) => {
      const updated = await tx.player.update({
        where: { id },
        data: playerData(parsed.data)
      })
      if (normalized.accounts) {
        await syncPlayerAccounts(tx, id, normalized.accounts)
      }
      // A player leaving a team stops being its linked captain.
      if (existing.teamId && existing.teamId !== updated.teamId) {
        await tx.team.updateMany({
          where: { id: existing.teamId, captainPlayerId: id },
          data: { captainPlayerId: null }
        })
      }
      return tx.player.findUniqueOrThrow({
        where: { id },
        include: { accounts: true }
      })
    })
    broadcast('players')
    return NextResponse.json({ player })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return apiError('Игровой ID уже привязан к другому игроку', 409)
    }
    return serverError(error)
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    await prisma.player.delete({ where: { id } })
    broadcast('players')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return serverError(error)
  }
}
