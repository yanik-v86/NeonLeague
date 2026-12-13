import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { seasonData } from '@/lib/admin-data'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { seasonSchema } from '@/lib/schemas'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  const seasons = await prisma.season.findMany({
    orderBy: { number: 'desc' },
    include: { _count: { select: { tournaments: true, pointEvents: true } } }
  })
  return NextResponse.json({ seasons })
}

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, seasonSchema)
  if (parsed.error) return parsed.error
  const input = parsed.data

  try {
    const exists = await prisma.season.findUnique({ where: { number: input.number } })
    if (exists) return apiError(`Сезон с номером ${input.number} уже существует`, 409)

    const season = await prisma.$transaction(async (tx) => {
      if (input.isCurrent) {
        await tx.season.updateMany({ data: { isCurrent: false } })
      }
      return tx.season.create({ data: seasonData(input) })
    })

    broadcast('seasons')
    return NextResponse.json({ season }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
