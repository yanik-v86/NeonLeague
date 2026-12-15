import { NextResponse } from 'next/server'
import { apiError, serverError } from '@/lib/api'
import { apiClientGuard } from '@/lib/api-auth'
import { heartbeatIntegrationMatch, IntegrationError } from '@/lib/integration'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Params) {
  const auth = await apiClientGuard(request)
  if (auth.error) return auth.error
  const { id } = await params
  try {
    const result = await heartbeatIntegrationMatch(id, auth.client)
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof IntegrationError) {
      return apiError(error.message, error.status)
    }
    return serverError(error)
  }
}
