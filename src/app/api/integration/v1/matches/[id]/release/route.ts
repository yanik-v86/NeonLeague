import { NextResponse } from 'next/server'
import { apiError, serverError } from '@/lib/api'
import { apiClientGuard } from '@/lib/api-auth'
import { IntegrationError, releaseIntegrationMatch } from '@/lib/integration'
import { broadcast } from '@/lib/realtime'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Params) {
  const auth = await apiClientGuard(request)
  if (auth.error) return auth.error
  const { id } = await params
  try {
    const match = await releaseIntegrationMatch(id, auth.client)
    broadcast('tournament')
    return NextResponse.json(match)
  } catch (error) {
    if (error instanceof IntegrationError) {
      return apiError(error.message, error.status)
    }
    return serverError(error)
  }
}
