import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth'

export async function GET() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const payload = await verifySessionToken(token)
  if (!payload) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
  return NextResponse.json({
    authenticated: true,
    username: (payload.username as string) || 'admin'
  })
}
