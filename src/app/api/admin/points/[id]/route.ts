import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'

type Params = { params: Promise<{ id: string }> }

export async function DELETE(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    const event = await prisma.pointEvent.findUnique({ where: { id } })
    if (!event) return apiError('Начисление не найдено', 404)
    if (event.matchId) {
      return apiError(
        'Это начисление за матч. Измените результат матча в турнирной сетке, чтобы скорректировать баллы.',
        409
      )
    }
    await prisma.pointEvent.delete({ where: { id } })
    broadcast('points')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return serverError(error)
  }
}
