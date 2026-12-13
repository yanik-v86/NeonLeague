import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { teamData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { recomputeBracket } from '@/lib/tournament'
import { teamSchema } from '@/lib/schemas'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  const parsed = await parseJson(request, teamSchema)
  if (parsed.error) return parsed.error

  try {
    const duplicate = await prisma.team.findFirst({
      where: { tag: parsed.data.tag, NOT: { id } }
    })
    if (duplicate) {
      return apiError(`Команда с тегом ${parsed.data.tag} уже существует`, 409)
    }

    const team = await prisma.team.update({
      where: { id },
      data: teamData(parsed.data)
    })
    broadcast('teams')
    return NextResponse.json({ team })
  } catch (error) {
    return serverError(error)
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    const entryTournaments = await prisma.tournamentEntry.findMany({
      where: { teamId: id },
      select: { tournamentId: true }
    })

    await prisma.$transaction(async (tx) => {
      await tx.pointEvent.deleteMany({
        where: { teamId: id, playerId: null }
      })
      await tx.team.delete({ where: { id } })
    })

    for (const tournamentId of new Set(entryTournaments.map((row) => row.tournamentId))) {
      await recomputeBracket(tournamentId)
    }

    broadcast('teams')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return serverError(error)
  }
}
