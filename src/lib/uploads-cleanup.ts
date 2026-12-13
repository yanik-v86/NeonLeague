import { readdir, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { prisma } from '@/lib/prisma'
import {
  IMAGE_CONTENT_TYPES,
  uploadDir,
  uploadFilenameFromUrl,
  UPLOAD_URL_PREFIX
} from '@/lib/uploads'

// Freshly uploaded files are written before the form is saved, so a grace
// window keeps images that are still being attached in the admin panel.
export const ORPHAN_GRACE_MS = 60 * 60 * 1000

const SETTINGS_URL_PATTERN = new RegExp(`${UPLOAD_URL_PREFIX}[\\w.-]+`, 'g')

export type UploadCleanupResult = {
  scanned: number
  referenced: number
  removed: number
  freedBytes: number
  skippedRecent: number
  failed: number
}

async function collectReferencedFilenames() {
  const [teams, players, games, settings] = await Promise.all([
    prisma.team.findMany({ select: { logoUrl: true, coverUrl: true } }),
    prisma.player.findMany({ select: { photoUrl: true } }),
    prisma.game.findMany({ select: { logoUrl: true, coverUrl: true } }),
    prisma.setting.findMany({ select: { value: true } })
  ])

  const referenced = new Set<string>()
  const add = (url: string | null | undefined) => {
    const filename = uploadFilenameFromUrl(url)
    if (filename) referenced.add(filename)
  }

  for (const team of teams) {
    add(team.logoUrl)
    add(team.coverUrl)
  }
  for (const player of players) add(player.photoUrl)
  for (const game of games) {
    add(game.logoUrl)
    add(game.coverUrl)
  }
  // Settings are free-form text: keep any upload URL mentioned there too.
  for (const setting of settings) {
    for (const match of setting.value.match(SETTINGS_URL_PATTERN) ?? []) add(match)
  }

  return referenced
}

export async function cleanupOrphanUploads(options: {
  graceMs?: number
} = {}): Promise<UploadCleanupResult> {
  const graceMs = options.graceMs ?? ORPHAN_GRACE_MS
  const referenced = await collectReferencedFilenames()
  const dir = uploadDir()
  const result: UploadCleanupResult = {
    scanned: 0,
    referenced: referenced.size,
    removed: 0,
    freedBytes: 0,
    skippedRecent: 0,
    failed: 0
  }

  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return result
    throw error
  }

  const threshold = Date.now() - graceMs

  for (const entry of entries) {
    if (!entry.isFile()) continue
    const ext = path.extname(entry.name).slice(1).toLowerCase()
    if (!IMAGE_CONTENT_TYPES[ext]) continue

    result.scanned += 1
    if (referenced.has(entry.name)) continue

    const filePath = path.join(dir, entry.name)
    let info
    try {
      info = await stat(filePath)
    } catch {
      continue
    }
    if (info.mtimeMs > threshold) {
      result.skippedRecent += 1
      continue
    }

    try {
      await unlink(filePath)
      result.removed += 1
      result.freedBytes += info.size
    } catch {
      result.failed += 1
    }
  }

  return result
}
