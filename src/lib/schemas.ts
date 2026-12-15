import { z } from 'zod'

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable()
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .refine(
    (value) => !value || value.startsWith('/') || /^https?:\/\//i.test(value),
    'Укажите ссылку или загрузите файл'
  )

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Введите логин').max(100),
  password: z.string().min(1, 'Введите пароль').max(200)
})

export const teamSchema = z.object({
  name: z.string().trim().min(2, 'Название: минимум 2 символа').max(60),
  tag: z
    .string()
    .trim()
    .min(2, 'Тег: минимум 2 символа')
    .max(8, 'Тег: максимум 8 символов')
    .transform((value) => value.toUpperCase()),
  city: optionalText(80),
  motto: optionalText(140),
  description: optionalText(1600),
  logoUrl: imageUrl,
  coverUrl: imageUrl,
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Цвет должен быть в формате #22d3ee')
    .default('#22d3ee'),
  captain: optionalText(80),
  captainPlayerId: optionalText(60),
  seed: z
    .number()
    .int('Посев должен быть целым числом')
    .min(1, 'Посев от 1')
    .max(999)
    .optional()
    .nullable(),
  socials: z
    .object({
      telegram: optionalText(200),
      twitch: optionalText(200),
      youtube: optionalText(200),
      website: optionalText(200)
    })
    .optional()
    .nullable()
})

export const playerAccountSchema = z.object({
  gameId: z.string().trim().min(1).max(60),
  externalId: z.string().trim().max(120)
})

export const playerSchema = z.object({
  nickname: z.string().trim().min(2, 'Никнейм: минимум 2 символа').max(40),
  fullName: optionalText(100),
  role: optionalText(60),
  country: optionalText(60),
  photoUrl: imageUrl,
  teamId: optionalText(60),
  isActive: z.boolean().optional().default(true),
  accounts: z.array(playerAccountSchema).max(100).optional()
})

export const apiClientSchema = z.object({
  name: z.string().trim().min(2, 'Название сервера: минимум 2 символа').max(80),
  gameId: z.string().trim().min(1, 'Выберите игру')
})

export const apiClientUpdateSchema = z.object({
  isActive: z.boolean()
})

export const pointSchema = z.object({
  targetType: z.enum(['team', 'player']),
  targetId: z.string().trim().min(1, 'Выберите команду или игрока'),
  amount: z
    .number()
    .int('Баллы должны быть целым числом')
    .min(-100000)
    .max(100000)
    .refine((value) => value !== 0, 'Количество баллов не может быть нулевым'),
  reason: optionalText(200),
  category: z.enum(['AWARD', 'BONUS', 'PENALTY']).default('AWARD'),
  seasonId: optionalText(60),
  gameId: optionalText(60)
})

export const gameSchema = z.object({
  name: z.string().trim().min(2, 'Название игры: минимум 2 символа').max(60),
  shortName: optionalText(16),
  slug: z
    .string()
    .trim()
    .min(2, 'Слаг: минимум 2 символа')
    .max(40)
    .regex(/^[a-z0-9-]+$/, 'Слаг: строчные латинские буквы, цифры и дефис'),
  description: optionalText(1200),
  logoUrl: imageUrl,
  coverUrl: imageUrl,
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Цвет должен быть в формате #22d3ee')
    .default('#22d3ee'),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(0)
})

export const seasonSchema = z.object({
  number: z.number().int('Номер сезона — целое число').min(1, 'Номер от 1').max(999),
  name: z.string().trim().min(2, 'Название сезона: минимум 2 символа').max(80),
  description: optionalText(600),
  status: z.enum(['DRAFT', 'LIVE', 'FINISHED']).optional(),
  startsAt: z.string().trim().max(40).optional().nullable(),
  endsAt: z.string().trim().max(40).optional().nullable(),
  isCurrent: z.boolean().optional().default(false),
  gameIds: z.array(z.string().trim().min(1).max(60)).max(200).optional()
})

export const matchSchema = z.object({
  scoreA: z.number().int('Счёт должен быть целым').min(0).max(99).nullable().optional(),
  scoreB: z.number().int('Счёт должен быть целым').min(0).max(99).nullable().optional(),
  status: z.enum(['SCHEDULED', 'LIVE', 'FINISHED']).optional(),
  bestOf: z.number().int().refine((v) => [1, 3, 5, 7].includes(v), 'Формат: Bo1, Bo3, Bo5 или Bo7').optional(),
  scheduledAt: z.string().trim().max(40).optional().nullable(),
  teamAId: z.string().trim().max(60).optional().nullable(),
  teamBId: z.string().trim().max(60).optional().nullable()
})

export const tournamentEntrySchema = z.object({
  teamId: z.string().trim().min(1).max(60),
  seed: z.number().int().min(1).max(32)
})

export const tournamentSchema = z.object({
  id: z.string().trim().min(1, 'Турнир не выбран'),
  name: z.string().trim().min(2, 'Название турнира: минимум 2 символа').max(100),
  subtitle: optionalText(200),
  prizePool: optionalText(100),
  status: z.enum(['DRAFT', 'LIVE', 'FINISHED']).optional(),
  bracketSize: z
    .number()
    .int()
    .refine((value) => [2, 4, 8, 16, 32].includes(value), 'Размер сетки: 2, 4, 8, 16 или 32')
    .optional(),
  winPoints: z.number().int().min(0).max(100).optional(),
  apiEnabled: z.boolean().optional(),
  championPoints: z.number().int().min(0).max(100).optional(),
  playerWinPoints: z.number().int().min(0).max(100).optional(),
  playerKillPoints: z.number().int().min(0).max(100).optional(),
  playerAssistPoints: z.number().int().min(0).max(100).optional(),
  playerDeathPoints: z.number().int().min(-100).max(100).optional(),
  playerMvpPoints: z.number().int().min(0).max(100).optional(),
  bestOfByDepth: z
    .array(
      z
        .number()
        .int()
        .refine((value) => [1, 3, 5, 7].includes(value), 'Формат раунда: Bo1, Bo3, Bo5 или Bo7')
    )
    .length(5, 'Нужно 5 форматов: финал, полуфинал, четвертьфинал, 1/8 и 1/16')
    .optional(),
  entries: z.array(tournamentEntrySchema).max(32, 'Максимум 32 участника').optional()
})

export const createTournamentSchema = z.object({
  seasonId: z.string().trim().min(1, 'Выберите сезон'),
  gameId: z.string().trim().min(1, 'Выберите игру')
})

export const tournamentActionSchema = z.object({
  tournamentId: z.string().trim().min(1, 'Турнир не выбран')
})

const integrationPlayerStatSchema = z
  .object({
    externalId: optionalText(120),
    playerId: optionalText(120),
    nickname: optionalText(120),
    kills: z.number().int().min(0).max(100000).optional().default(0),
    deaths: z.number().int().min(0).max(100000).optional().default(0),
    assists: z.number().int().min(0).max(100000).optional().default(0),
    mvp: z.number().int().min(0).max(1000).optional().default(0)
  })
  .refine(
    (value) => Boolean(value.externalId || value.playerId || value.nickname),
    'Укажите один из идентификаторов игрока: externalId, playerId или nickname'
  )

export const integrationMapSchema = z.object({
  mapName: optionalText(80),
  scoreA: z.number().int('Счёт должен быть целым').min(0).max(999),
  scoreB: z.number().int('Счёт должен быть целым').min(0).max(999),
  sideA: z.enum(['CT', 'T']).optional().nullable(),
  sideB: z.enum(['CT', 'T']).optional().nullable(),
  players: z.array(integrationPlayerStatSchema).max(64).optional().default([])
})

export const settingsSchema = z.object({
  eventName: z.string().trim().min(2, 'Название события: минимум 2 символа').max(100),
  eventTagline: z.string().trim().max(200),
  eventDates: z.string().trim().max(100),
  venue: z.string().trim().max(120),
  prizePool: z.string().trim().max(100),
  organizer: z.string().trim().max(100),
  tickerText: z.string().trim().max(500),
  footerNote: z.string().trim().max(200)
})

export type TeamInput = z.infer<typeof teamSchema>
export type PlayerInput = z.infer<typeof playerSchema>
export type PointInput = z.infer<typeof pointSchema>
export type MatchInput = z.infer<typeof matchSchema>
export type TournamentInput = z.infer<typeof tournamentSchema>
export type TournamentEntryInput = z.infer<typeof tournamentEntrySchema>
export type GameInput = z.infer<typeof gameSchema>
export type SeasonInput = z.infer<typeof seasonSchema>
export type SettingsInput = z.infer<typeof settingsSchema>
export type ApiClientInput = z.infer<typeof apiClientSchema>
export type IntegrationMapInput = z.infer<typeof integrationMapSchema>
