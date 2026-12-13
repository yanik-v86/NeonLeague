import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { playerData } from '@/lib/admin-data'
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
    if (parsed.data.teamId) {
      const team = await prisma.team.findUnique({ where: { id: parsed.data.teamId } })
      if (!team) return apiError('Команда не найдена', 404)
    }
    const player = await prisma.player.update({
      where: { id },
      data: playerData(parsed.data)
    })
    broadcast('players')
    return NextResponse.json({ player })
  } catch (error) {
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
