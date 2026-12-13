import { NextResponse } from 'next/server'
import { parseJson } from '@/lib/api'
import {
  checkCredentials,
  createSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions
} from '@/lib/auth'
import { loginSchema } from '@/lib/schemas'

type Bucket = { count: number; resetAt: number }
const globalForLimit = globalThis as unknown as { __loginBuckets?: Map<string, Bucket> }
const buckets = (globalForLimit.__loginBuckets ??= new Map<string, Bucket>())

function clientKey(request: Request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local'
  )
}

export async function POST(request: Request) {
  const key = clientKey(request)
  const now = Date.now()
  const bucket = buckets.get(key)
  if (bucket && bucket.resetAt > now && bucket.count >= 10) {
    return NextResponse.json(
      { error: 'Слишком много попыток. Попробуйте позже.' },
      { status: 429 }
    )
  }
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 0, resetAt: now + 10 * 60 * 1000 })
  }

  const parsed = await parseJson(request, loginSchema)
  if (parsed.error) return parsed.error

  const { username, password } = parsed.data
  if (!checkCredentials(username, password)) {
    const current = buckets.get(key)!
    current.count += 1
    await new Promise((resolve) => setTimeout(resolve, 350))
    return NextResponse.json(
      { error: 'Неверный логин или пароль' },
      { status: 401 }
    )
  }

  buckets.delete(key)
  const token = await createSessionToken(username)
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions)
  return response
}
