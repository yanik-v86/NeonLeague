export type TeamArtPalette = {
  primary: string
  secondary: string
}

export type TeamArtInput = {
  name: string
  tag: string
  city?: string
  seasonNumber?: number | null
  palette: TeamArtPalette
  variant?: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function hslToHex(hue: number, saturation: number, lightness: number) {
  const s = saturation / 100
  const l = lightness / 100
  const k = (n: number) => (n + hue / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const channel = (n: number) =>
    Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))))
  return `#${[channel(0), channel(8), channel(4)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`
}

const FALLBACK_ACCENT = '#22d3ee'
// Analogous hue step: small enough to keep the pair in one colour family.
const COMPANION_SHIFT = 12

function normalizeHex(value?: string | null) {
  if (!value) return FALLBACK_ACCENT
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim())
  return match ? `#${match[1].toLowerCase()}` : FALLBACK_ACCENT
}

function hexToHsl(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const lightness = (max + min) / 2
  const delta = max - min

  let hue = 0
  let saturation = 0
  if (delta !== 0) {
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
    if (max === r) hue = ((g - b) / delta) % 6
    else if (max === g) hue = (b - r) / delta + 2
    else hue = (r - g) / delta + 4
    hue *= 60
    if (hue < 0) hue += 360
  }

  return { hue, saturation: saturation * 100, lightness: lightness * 100 }
}

// Deterministic companion pair built from the team accent colour, so a logo
// and a cover generated separately always share the same palette.
export function teamArtPalette(accentColor?: string | null): TeamArtPalette {
  const { hue, saturation, lightness } = hexToHsl(normalizeHex(accentColor))
  const primarySaturation = clamp(saturation, 42, 90)
  const primaryLightness = clamp(lightness, 52, 68)

  return {
    primary: hslToHex(hue, primarySaturation, primaryLightness),
    secondary: hslToHex(
      (hue + COMPANION_SHIFT) % 360,
      clamp(primarySaturation - 6, 38, 86),
      clamp(primaryLightness + 8, 58, 76)
    )
  }
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function cleanTag(name: string, tag: string) {
  const source = (tag || name)
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toUpperCase()
  if (source) return source.slice(0, 4)

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase()
  return initials.slice(0, 4) || 'TM'
}

function seasonLine(seasonNumber?: number | null) {
  if (!seasonNumber || seasonNumber < 1) return 'NEON LEAGUE'
  return `NEON LEAGUE · SEASON ${String(seasonNumber).padStart(2, '0')}`
}

export function buildTeamLogoSvg(input: TeamArtInput) {
  const { palette, variant = 0 } = input
  const tag = cleanTag(input.name, input.tag)
  const primary = palette.primary
  const secondary = palette.secondary
  const drift = variant % 4
  const tagSize = clamp(Math.round(340 / Math.max(2, tag.length)), 64, 112)
  const orbitLeft = drift % 2 === 0
  const seasonText = input.seasonNumber ? `SEASON ${String(input.seasonNumber).padStart(2, '0')}` : 'ESPORTS'
  const orbitA = orbitLeft
    ? 'M108 214 L140 198 L140 166 L172 148'
    : 'M108 244 L140 226 L140 192 L172 174'
  const orbitB = orbitLeft
    ? 'M292 214 L260 198 L260 166 L228 148'
    : 'M292 244 L260 226 L260 192 L228 174'

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0c1424"/>
      <stop offset="1" stop-color="#04060d"/>
    </linearGradient>
    <linearGradient id="logo-line" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${primary}" stop-opacity="0.95"/>
      <stop offset="1" stop-color="${secondary}" stop-opacity="0.3"/>
    </linearGradient>
    <filter id="logo-glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="7" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <pattern id="logo-grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="${primary}" stroke-opacity="0.08"/>
    </pattern>
  </defs>
  <path d="M200 20 L356 110 L356 290 L200 380 L44 290 L44 110 Z" fill="url(#logo-bg)" stroke="url(#logo-line)" stroke-width="3"/>
  <path d="M200 34 L344 116 L344 284 L200 366 L56 284 L56 116 Z" fill="none" stroke="${primary}" stroke-opacity="0.28"/>
  <path d="M200 20 L356 110 L356 290 L200 380 L44 290 L44 110 Z" fill="url(#logo-grid)" opacity="0.8"/>
  <path d="M78 144 L78 116 L96 116 M322 144 L322 116 L304 116 M78 256 L78 284 L96 284 M322 256 L322 284 L304 284" fill="none" stroke="${primary}" stroke-width="3" filter="url(#logo-glow)"/>
  <path d="${orbitA}" fill="none" stroke="${secondary}" stroke-opacity="0.45" stroke-width="2"/>
  <path d="${orbitB}" fill="none" stroke="${secondary}" stroke-opacity="0.45" stroke-width="2"/>
  <circle cx="200" cy="200" r="112" fill="none" stroke="${primary}" stroke-opacity="0.15" stroke-dasharray="3 10"/>
  <text x="200" y="238" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${tagSize}" font-weight="900" fill="${primary}" letter-spacing="2" filter="url(#logo-glow)">${escapeXml(tag)}</text>
  <text x="200" y="286" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="#94a3b8" letter-spacing="9">ESPORTS</text>
  <text x="200" y="104" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" fill="${primary}" fill-opacity="0.7" letter-spacing="5">${escapeXml(seasonText)}</text>
</svg>`
}

export function buildTeamCoverSvg(input: TeamArtInput) {
  const { palette, variant = 0 } = input
  const tag = cleanTag(input.name, input.tag)
  const name = (input.name || 'НОВАЯ КОМАНДА').trim().toUpperCase()
  const city = (input.city || '').trim().toUpperCase().slice(0, 32)
  const primary = palette.primary
  const secondary = palette.secondary
  const tilt = variant % 2 === 0 ? -1 : 1
  const drift = (variant % 5) - 2
  const watermarkX = 1000 + drift * 40
  const barsX = 1200 + ((variant % 4) - 1) * 34
  const nameSize = name.length > 22 ? clamp(Math.round((96 * 22) / name.length), 42, 96) : 96
  const venue = city || 'NEON LEAGUE'

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 800" width="1600" height="800">
  <defs>
    <linearGradient id="cover-base" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#05070f"/>
      <stop offset="0.55" stop-color="#070c18"/>
      <stop offset="1" stop-color="#04060d"/>
    </linearGradient>
    <radialGradient id="cover-glow" cx="80%" cy="20%" r="80%">
      <stop offset="0" stop-color="${primary}" stop-opacity="0.34"/>
      <stop offset="0.55" stop-color="${primary}" stop-opacity="0.05"/>
      <stop offset="1" stop-color="${primary}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cover-sweep" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${primary}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${primary}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${secondary}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="cover-grid" width="64" height="64" patternUnits="userSpaceOnUse">
      <path d="M64 0H0V64" fill="none" stroke="${primary}" stroke-opacity="0.1"/>
    </pattern>
    <filter id="cover-blur"><feGaussianBlur stdDeviation="46"/></filter>
  </defs>
  <rect width="1600" height="800" fill="url(#cover-base)"/>
  <rect width="1600" height="800" fill="url(#cover-glow)"/>
  <rect width="1600" height="800" fill="url(#cover-grid)" opacity="0.55"/>
  <g opacity="0.55" filter="url(#cover-blur)">
    <circle cx="${1310 + drift * 30}" cy="170" r="190" fill="${primary}" fill-opacity="0.2"/>
    <circle cx="${180 - drift * 20}" cy="710" r="170" fill="${secondary}" fill-opacity="0.14"/>
  </g>
  <g transform="translate(1600 0) scale(${tilt} 1)">
    <path d="M300 0 L700 0 L400 800 L0 800 Z" fill="url(#cover-sweep)" opacity="0.6"/>
    <path d="M780 0 L840 0 L540 800 L480 800 Z" fill="${secondary}" opacity="0.24"/>
  </g>
  <g font-family="Arial, Helvetica, sans-serif">
    <text x="${watermarkX}" y="560" font-size="520" font-weight="900" fill="${primary}" fill-opacity="0.09" letter-spacing="-20">${escapeXml(tag)}</text>
    <text x="96" y="92" font-size="20" font-weight="700" fill="${primary}" letter-spacing="8">${escapeXml(seasonLine(input.seasonNumber))}</text>
    <text x="96" y="660" font-size="${nameSize}" font-weight="900" fill="#e2e8f0" letter-spacing="2">${escapeXml(name)}</text>
    <text x="100" y="716" font-size="24" fill="${secondary}" fill-opacity="0.75" letter-spacing="6">TEAM PROFILE // ${escapeXml(tag)}</text>
    <text x="1500" y="740" text-anchor="end" font-size="18" fill="#94a3b8" letter-spacing="4">${escapeXml(venue)}</text>
  </g>
  <g stroke="${primary}" stroke-width="2" opacity="0.8">
    <path d="M96 120 H320 M96 130 H240"/>
    <path d="M96 744 H556"/>
  </g>
  <g fill="${primary}" opacity="0.7">
    <rect x="${barsX}" y="96" width="8" height="40"/><rect x="${barsX + 16}" y="104" width="5" height="32"/>
    <rect x="${barsX + 28}" y="92" width="12" height="44"/><rect x="${barsX + 46}" y="108" width="4" height="28"/>
  </g>
  <rect x="60" y="60" width="1480" height="680" fill="none" stroke="${primary}" stroke-opacity="0.18"/>
</svg>`
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Не удалось отрисовать SVG'))
    image.src = url
  })
}

// Browser-only: rasterize a self-contained SVG string into a PNG file for upload.
export async function svgToPngFile(
  svg: string,
  width: number,
  height: number,
  filename: string
): Promise<File> {
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)
  try {
    const image = await loadImage(url)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas недоступен')
    context.drawImage(image, 0, 0, width, height)
    const png = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Не удалось создать PNG'))),
        'image/png'
      )
    })
    return new File([png], filename, { type: 'image/png' })
  } finally {
    URL.revokeObjectURL(url)
  }
}
