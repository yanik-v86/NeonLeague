import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { serverError } from '@/lib/api'
import { cleanupOrphanUploads } from '@/lib/uploads-cleanup'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Deletes upload files that no entity references. Safe to run repeatedly.
export async function POST() {
  const guard = await adminGuard()
  if (guard) return guard

  try {
    return NextResponse.json({ result: await cleanupOrphanUploads() })
  } catch (error) {
    return serverError(error)
  }
}
