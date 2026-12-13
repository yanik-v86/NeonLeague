import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({
      status: 'ok',
      realtime: Boolean((globalThis as { __neonIO?: unknown }).__neonIO),
      at: new Date().toISOString()
    })
  } catch {
    return NextResponse.json({ status: 'error' }, { status: 503 })
  }
}
