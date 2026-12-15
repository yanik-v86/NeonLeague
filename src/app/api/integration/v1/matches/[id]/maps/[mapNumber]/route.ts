import { NextResponse } from 'next/server'
import { apiError, parseJson, serverError } from '@/lib/api'
import { apiClientGuard } from '@/lib/api-auth'
import { IntegrationError, reportIntegrationMap } from '@/lib/integration'
import { broadcast } from '@/lib/realtime'
import { integrationMapSchema } from '@/lib/schemas'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string; mapNumber: string }> }

export async function POST(request: Request, { params }: Params) {
  const auth = await apiClientGuard(request)
  if (auth.error) return auth.error
  const { id, mapNumber: rawMapNumber } = await params
  const mapNumber = Number(rawMapNumber)
  if (!Number.isInteger(mapNumber)) {
    return apiError('Номер карты должен быть целым числом', 422)
  }

  const parsed = await parseJson(request, integrationMapSchema)
  if (parsed.error) return parsed.error

  try {
    const match = await reportIntegrationMap(id, auth.client, mapNumber, parsed.data)
    broadcast('tournament')
    broadcast('points')
    broadcast('leaderboard')
    return NextResponse.json(match)
  } catch (error) {
    if (error instanceof IntegrationError) {
      return apiError(error.message, error.status)
    }
    return serverError(error)
  }
}
