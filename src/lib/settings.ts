import { prisma } from '@/lib/prisma'

export const DEFAULT_SETTINGS = {
  eventName: 'NEON LEAGUE',
  eventTagline: 'АРЕНА ЦИФРОВЫХ ЧЕМПИОНОВ',
  eventDates: '12 — 14 ДЕКАБРЯ 2026',
  venue: 'CYBER ARENA · MOSCOW',
  prizePool: '₽ 1 000 000',
  organizer: 'NEON LEAGUE',
  tickerText: 'Добро пожаловать на арену. Данные обновляются в реальном времени.',
  footerNote: 'Официальный турнирный лидерборд'
} as const

export type AppSettings = { -readonly [K in keyof typeof DEFAULT_SETTINGS]: string }

export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[]

export async function getSettings(): Promise<AppSettings> {
  const rows = await prisma.setting.findMany()
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]))
  return SETTING_KEYS.reduce((acc, key) => {
    const value = stored[key]
    acc[key] = typeof value === 'string' && value.trim() ? value : DEFAULT_SETTINGS[key]
    return acc
  }, {} as AppSettings)
}

export async function saveSettings(input: Partial<AppSettings>) {
  const entries = SETTING_KEYS.filter(
    (key) => typeof input[key] === 'string'
  ).map((key) => ({
    key,
    value: String(input[key]).slice(0, 2000)
  }))

  await prisma.$transaction(
    entries.map((entry) =>
      prisma.setting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: entry
      })
    )
  )
}
