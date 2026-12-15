import { randomInt } from 'node:crypto'

export type SideDrawEntry = {
  mapNumber: number
  sideA: 'CT' | 'T'
  sideB: 'CT' | 'T'
}

const sideValues = ['CT', 'T'] as const

/** Draws CT/T sides for every possible map of a series. */
export function drawSides(bestOf: number): SideDrawEntry[] {
  const count = Math.max(1, bestOf)
  return Array.from({ length: count }, (_, index) => {
    const aPlaysCt = randomInt(2) === 0
    return {
      mapNumber: index + 1,
      sideA: aPlaysCt ? 'CT' : 'T',
      sideB: aPlaysCt ? 'T' : 'CT'
    }
  })
}

export function parseSideDraw(value: unknown): SideDrawEntry[] | null {
  if (!Array.isArray(value)) return null
  const entries: SideDrawEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') return null
    const record = item as Record<string, unknown>
    const mapNumber = Number(record.mapNumber)
    const sideA = typeof record.sideA === 'string' ? record.sideA.toUpperCase() : ''
    const sideB = typeof record.sideB === 'string' ? record.sideB.toUpperCase() : ''
    if (!Number.isInteger(mapNumber) || mapNumber < 1) return null
    if (!sideValues.includes(sideA as 'CT' | 'T')) return null
    if (!sideValues.includes(sideB as 'CT' | 'T')) return null
    if (sideA === sideB) return null
    if (entries.some((entry) => entry.mapNumber === mapNumber)) return null
    entries.push({
      mapNumber,
      sideA: sideA as 'CT' | 'T',
      sideB: sideB as 'CT' | 'T'
    })
  }
  return entries.sort((a, b) => a.mapNumber - b.mapNumber)
}

/**
 * A draw is valid for a match when its map count follows the series format
 * and every map has opposite sides for the two teams.
 */
export function ensureSideDraw(value: unknown, bestOf: number): SideDrawEntry[] | null {
  const parsed = parseSideDraw(value)
  if (!parsed || parsed.length !== bestOf) return null
  for (let mapNumber = 1; mapNumber <= bestOf; mapNumber += 1) {
    const entry = parsed.find((item) => item.mapNumber === mapNumber)
    if (!entry || entry.sideA === entry.sideB) return null
  }
  return parsed
}

export function sideDrawForMap(
  draw: SideDrawEntry[],
  mapNumber: number
): SideDrawEntry | null {
  return draw.find((entry) => entry.mapNumber === mapNumber) ?? null
}
