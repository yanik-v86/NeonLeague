import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { apiError, serverError } from '@/lib/api'
import { apiClientGuard } from '@/lib/api-auth'
import {
  IntegrationError,
  listIntegrationMatches,
  type IntegrationMatchFilter
} from '@/lib/integration'

export const dynamic = 'force-dynamic'

const filters: IntegrationMatchFilter[] = ['ready', 'live', 'mine', 'finished', 'all']

export async function GET(request: NextRequest) {
  const auth = await apiClientGuard(request)
  if (auth.error) return auth.error

  const raw = request.nextUrl.searchParams.get('status') || 'ready'
  if (!filters.includes(raw as IntegrationMatchFilter)) {
    return apiError(
      `Неизвестный фильтр status. Доступные значения: ${filters.join(', ')}`,
      422
    )
  }

  try {
    const result = await listIntegrationMatches(
      auth.client,
      raw as IntegrationMatchFilter
    )
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof IntegrationError) {
      return apiError(error.message, error.status)
    }
    return serverError(error)
  }
}
