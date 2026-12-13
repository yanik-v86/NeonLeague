import { NextResponse } from 'next/server'
import { getSettings } from '@/lib/settings'
import { serverError } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return NextResponse.json({ settings: await getSettings() }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' }
    })
  } catch (error) {
    return serverError(error)
  }
}
