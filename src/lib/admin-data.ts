import { Prisma } from '@prisma/client'
import type { GameInput, PlayerInput, SeasonInput, TeamInput } from '@/lib/schemas'

export function teamData(input: TeamInput) {
  return {
    name: input.name,
    tag: input.tag,
    city: input.city || null,
    motto: input.motto || null,
    description: input.description || null,
    logoUrl: input.logoUrl || null,
    coverUrl: input.coverUrl || null,
    accentColor: input.accentColor,
    captain: input.captain || null,
    captainPlayerId: input.captainPlayerId || null,
    seed: input.seed ?? null,
    ...(input.socials && Object.values(input.socials).some(Boolean)
      ? { socials: input.socials as Prisma.InputJsonValue }
      : {})
  }
}

export function playerData(input: PlayerInput) {
  return {
    nickname: input.nickname,
    fullName: input.fullName || null,
    role: input.role || null,
    country: input.country || null,
    photoUrl: input.photoUrl || null,
    teamId: input.teamId || null,
    isActive: input.isActive ?? true
  }
}

export function gameData(input: GameInput) {
  return {
    name: input.name,
    shortName: input.shortName || null,
    slug: input.slug,
    description: input.description || null,
    logoUrl: input.logoUrl || null,
    coverUrl: input.coverUrl || null,
    accentColor: input.accentColor,
    isActive: input.isActive ?? true,
    sortOrder: input.sortOrder ?? 0
  }
}

function parseDate(value: string | null | undefined) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function seasonData(input: SeasonInput) {
  return {
    number: input.number,
    name: input.name,
    description: input.description || null,
    status: input.status ?? 'DRAFT',
    startsAt: parseDate(input.startsAt),
    endsAt: parseDate(input.endsAt),
    isCurrent: input.isCurrent ?? false
  }
}
