import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { parseJson, serverError } from '@/lib/api'
import { broadcast } from '@/lib/realtime'
import { settingsSchema } from '@/lib/schemas'
import { getSettings, saveSettings } from '@/lib/settings'

export async function GET() {
  const guard = await adminGuard()
  if (guard) return guard
  return NextResponse.json({ settings: await getSettings() })
}

export async function PATCH(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, settingsSchema)
  if (parsed.error) return parsed.error

  try {
    await saveSettings(parsed.data)
    broadcast('settings')
    return NextResponse.json({ settings: await getSettings() })
  } catch (error) {
    return serverError(error)
  }
}
