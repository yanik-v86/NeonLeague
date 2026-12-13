import { NextResponse } from 'next/server'
import type { ZodType } from 'zod'

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

export async function parseJson<T>(
  request: Request,
  schema: ZodType<T>
): Promise<{ data: T; error?: never } | { data?: never; error: NextResponse }> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return { error: apiError('Некорректный JSON в запросе') }
  }
  const result = schema.safeParse(body)
  if (!result.success) {
    const issue = result.error.issues[0]
    return {
      error: apiError(issue?.message || 'Проверьте заполнение полей', 422)
    }
  }
  return { data: result.data }
}

export function serverError(error: unknown) {
  const message =
    error instanceof Error ? error.message : 'Внутренняя ошибка сервера'
  console.error('[api]', error)
  return NextResponse.json({ error: message }, { status: 500 })
}
