import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { apiClientUpdateSchema } from '@/lib/schemas'

type Params = { params: Promise<{ id: string }> }

const clientSelect = {
  id: true,
  name: true,
  gameId: true,
  isActive: true,
  lastUsedAt: true,
  createdAt: true,
  game: { select: { id: true, name: true, slug: true, shortName: true, accentColor: true } }
} as const

export async function PATCH(request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  const parsed = await parseJson(request, apiClientUpdateSchema)
  if (parsed.error) return parsed.error

  try {
    const existing = await prisma.apiClient.findUnique({ where: { id }, select: { id: true } })
    if (!existing) return apiError('API-ключ не найден', 404)
    const client = await prisma.apiClient.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
      select: clientSelect
    })
    return NextResponse.json({ client })
  } catch (error) {
    return serverError(error)
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  try {
    const existing = await prisma.apiClient.findUnique({ where: { id }, select: { id: true } })
    if (!existing) return apiError('API-ключ не найден', 404)
    await prisma.apiClient.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return serverError(error)
  }
}
