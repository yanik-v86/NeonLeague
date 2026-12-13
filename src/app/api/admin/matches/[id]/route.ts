import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, parseJson, serverError } from '@/lib/api'
import { broadcast } from '@/lib/realtime'
import { matchSchema } from '@/lib/schemas'
import { updateMatch } from '@/lib/tournament'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Params) {
  const guard = await adminGuard()
  if (guard) return guard
  const { id } = await params

  const parsed = await parseJson(request, matchSchema)
  if (parsed.error) return parsed.error

  try {
    const tournament = await updateMatch(id, parsed.data)
    broadcast('tournament')
    broadcast('points')
    return NextResponse.json({ tournament })
  } catch (error) {
    if (error instanceof Error) return apiError(error.message, 400)
    return serverError(error)
  }
}
