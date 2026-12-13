import { Prisma } from '@prisma/client'
import type { PlayerInput, TeamInput } from '@/lib/schemas'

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
