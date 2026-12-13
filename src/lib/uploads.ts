import path from 'node:path'

export const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif'
}

export const IMAGE_CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif'
}

export const UPLOAD_URL_PREFIX = '/api/uploads/'

export function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || './data/uploads')
}

// Returns the on-disk filename for a stored /api/uploads/<file> URL.
export function uploadFilenameFromUrl(url: string | null | undefined) {
  if (!url || !url.startsWith(UPLOAD_URL_PREFIX)) return null
  const filename = url.slice(UPLOAD_URL_PREFIX.length).split(/[?#]/)[0]
  if (!filename || filename.includes('/') || filename.includes('\\')) return null
  if (filename === '.' || filename === '..') return null
  return filename
}
