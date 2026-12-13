import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { apiError, serverError } from '@/lib/api'
import { MIME_EXT, uploadDir } from '@/lib/uploads'

export const runtime = 'nodejs'

const MAX_SIZE = 6 * 1024 * 1024

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  try {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return apiError('Файл не выбран')
    if (file.size === 0) return apiError('Файл пустой')
    if (file.size > MAX_SIZE) return apiError('Максимальный размер файла — 6 МБ', 413)

    const ext = MIME_EXT[file.type]
    if (!ext) {
      return apiError('Поддерживаются PNG, JPG, WEBP, GIF и AVIF', 415)
    }

    const dir = uploadDir()
    await mkdir(dir, { recursive: true })
    const filename = `${Date.now()}-${randomUUID()}.${ext}`
    const bytes = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(dir, filename), bytes)

    return NextResponse.json({ url: `/api/uploads/${filename}` })
  } catch (error) {
    return serverError(error)
  }
}
