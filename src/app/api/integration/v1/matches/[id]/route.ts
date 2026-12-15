import { NextResponse } from 'next/server'
import { apiError, serverError } from '@/lib/api'
import { apiClientGuard } from '@/lib/api-auth'
import { getIntegrationMatch, IntegrationError } from '@/lib/integration'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function GET(request: Request, { params }: Params) {
  const auth = await apiClientGuard(request)
  if (auth.error) return auth.error
  const { id } = await params
  try {
    const match = await getIntegrationMatch(id, auth.client)
    return NextResponse.json(match)
  } catch (error) {
    if (error instanceof IntegrationError) {
      return apiError(error.message, error.status)
    }
    return serverError(error)
  }
}
