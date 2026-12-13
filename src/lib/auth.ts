import { createHash, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'
import { NextResponse } from 'next/server'

export const SESSION_COOKIE = 'neon_admin'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

function getSecret() {
  const value =
    process.env.AUTH_SECRET ||
    'neon-league-development-secret-change-me-before-production'
  return new TextEncoder().encode(value)
}

export async function createSessionToken(username: string) {
  return new SignJWT({ role: 'admin', username })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret())
}

export async function verifySessionToken(token: string | undefined | null) {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecret())
    if (payload.role !== 'admin') return null
    return payload
  } catch {
    return null
  }
}

export async function isAdmin() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  const payload = await verifySessionToken(token)
  return Boolean(payload)
}

/** Returns a 401 response when the current request is not an authenticated admin. */
export async function adminGuard(): Promise<NextResponse | null> {
  if (await isAdmin()) return null
  return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
}

export function safeCompare(a: string, b: string) {
  const left = createHash('sha256').update(a).digest()
  const right = createHash('sha256').update(b).digest()
  return timingSafeEqual(left, right)
}

export function checkCredentials(username: string, password: string) {
  const expectedUser = process.env.ADMIN_USERNAME || 'admin'
  const expectedPassword = process.env.ADMIN_PASSWORD || 'neon-admin'
  return safeCompare(username, expectedUser) && safeCompare(password, expectedPassword)
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_TTL_SECONDS
}
