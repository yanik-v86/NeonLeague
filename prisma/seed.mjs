import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000)

const settings = {
  eventName: 'NEON LEAGUE',
  eventTagline: 'АРЕНА ЦИФРОВЫХ ЧЕМПИОНОВ',
  eventDates: '12 — 14 ДЕКАБРЯ 2026',
  venue: 'CYBER ARENA · MOSCOW',
  prizePool: '₽ 1 000 000',
  organizer: 'NEON LEAGUE',
  tickerText: 'Добро пожаловать на арену. Данные обновляются в реальном времени.',
  footerNote: 'Официальный турнирный лидерборд'
}

const demoGames = [
  {
    slug: 'cs2',
    name: 'Counter-Strike 2',
    shortName: 'CS2',
    description: 'Тактический шутер 5×5 — основная дисциплина лиги.',
    accentColor: '#f59e0b',
    sortOrder: 0
  },
  {
    slug: 'dota2',
    name: 'Dota 2',
    shortName: 'DOTA 2',
    description: 'Командная MOBA 5×5: драфт, карта и борьба за объекты.',
    accentColor: '#f87171',
    sortOrder: 1
  }
]

const demoTeams = [
  {
    slug: 'void-runners',
    name: 'VOID RUNNERS',
    tag: 'VR',
    city: 'Москва',
    motto: 'Из пустоты — в легенды.',
    description:
      'Команда, которая переписывает правила игры на ходу. Void Runners известны агрессивным темпом, нестандартными пиками и умением переворачивать матчи, которые уже кажутся проигранными.',
    accentColor: '#e879f9',
    captain: 'Nox',
    bonus: 40,
    players: [
      { nick: 'Nox', name: 'Никита Волков', role: 'Дуэлянт', country: 'RU', points: 125, recent: 4 },
      { nick: 'Wraith', name: 'Артём Белов', role: 'Инициатор', country: 'RU', points: 115, recent: 48 },
      { nick: 'Pulse', name: 'Максим Орлов', role: 'Контроллер', country: 'BY', points: 95, recent: 310 },
      { nick: 'Kira', name: 'Кира Соколова', role: 'Страж', country: 'RU', points: 85, recent: 620 }
    ]
  },
  {
    slug: 'neon-sharks',
    name: 'NEON SHARKS',
    tag: 'NSH',
    city: 'Санкт-Петербург',
    motto: 'Акулы не спят. Они охотятся.',
    description:
      'Действующие лидеры сезона. Сбалансированный состав, холодный расчёт и лучшая статистика клатчей на арене. Neon Sharks редко ошибаются и никогда не отпускают преимущество.',
    accentColor: '#22d3ee',
    captain: 'Ripley',
    bonus: 60,
    players: [
      { nick: 'Ripley', name: 'Даниил Крылов', role: 'Дуэлянт', country: 'RU', points: 130, recent: 2 },
      { nick: 'Jaws', name: 'Егор Савельев', role: 'Инициатор', country: 'RU', points: 120, recent: 26 },
      { nick: 'Tide', name: 'Мария Лебедева', role: 'Контроллер', country: 'KZ', points: 100, recent: 140 },
      { nick: 'Hunter', name: 'Илья Новиков', role: 'Страж', country: 'RU', points: 90, recent: 400 }
    ]
  },
  {
    slug: 'cyber-wolves',
    name: 'CYBER WOLVES',
    tag: 'CW',
    city: 'Казань',
    motto: 'Стая всегда возвращается.',
    description:
      'Самый сплочённый коллектив лиги. Cyber Wolves играют от командной синергии и дисциплины, выматывая соперника затяжными раундами и безупречной ротацией.',
    accentColor: '#a3e635',
    captain: 'Fenrir',
    bonus: 30,
    players: [
      { nick: 'Fenrir', name: 'Роман Громов', role: 'Дуэлянт', country: 'RU', points: 110, recent: 35 },
      { nick: 'Luna', name: 'Алина Морозова', role: 'Страж', country: 'RU', points: 100, recent: 180 },
      { nick: 'Rook', name: 'Дмитрий Ковалёв', role: 'Контроллер', country: 'BY', points: 90, recent: 500 },
      { nick: 'Stalker', name: 'Тимур Ахметов', role: 'Инициатор', country: 'KZ', points: 80, recent: 900 }
    ]
  },
  {
    slug: 'phantom-byte',
    name: 'PHANTOM BYTE',
    tag: 'PB',
    city: 'Екатеринбург',
    motto: 'Мы там, где тебя нет.',
    description:
      'Мастера неожиданных решений и информационной войны. Phantom Byte способны разобрать соперника по кадрам ещё до старта матча и превратить хаос в преимущество.',
    accentColor: '#a78bfa',
    captain: 'Cipher',
    bonus: 15,
    players: [
      { nick: 'Cipher', name: 'Алексей Фомин', role: 'Контроллер', country: 'RU', points: 90, recent: 70 },
      { nick: 'Echo', name: 'София Ким', role: 'Инициатор', country: 'KZ', points: 80, recent: 220 },
      { nick: 'Nova', name: 'Полина Захарова', role: 'Дуэлянт', country: 'RU', points: 70, recent: 640 },
      { nick: 'Glitch', name: 'Никита Егоров', role: 'Страж', country: 'RU', points: 60, recent: 1100 }
    ]
  },
  {
    slug: 'quantum-edge',
    name: 'QUANTUM EDGE',
    tag: 'QE',
    city: 'Новосибирск',
    motto: 'Каждый выбор — новая реальность.',
    description:
      'Аналитический центр лиги. Quantum Edge строят игру на вероятностях и точных расчётах, а их тренерский штаб считается одним из сильнейших на турнире.',
    accentColor: '#fb923c',
    captain: 'Qubit',
    bonus: 20,
    players: [
      { nick: 'Qubit', name: 'Сергей Панов', role: 'Дуэлянт', country: 'RU', points: 105, recent: 55 },
      { nick: 'Vector', name: 'Анна Гусева', role: 'Инициатор', country: 'RU', points: 95, recent: 260 },
      { nick: 'Ion', name: 'Арсений Ким', role: 'Страж', country: 'KZ', points: 85, recent: 480 },
      { nick: 'Zen', name: 'Владислав Ли', role: 'Контроллер', country: 'RU', points: 75, recent: 1000 }
    ]
  },
  {
    slug: 'ghost-protocol',
    name: 'GHOST PROTOCOL',
    tag: 'GP',
    city: 'Минск',
    motto: 'Тишина перед ударом.',
    description:
      'Команда с лучшей скрытной статистикой сезона. Ghost Protocol умеют исчезать с радаров и появляться в самый неудобный момент — особенно на решающих раундах.',
    accentColor: '#f472b6',
    captain: 'Specter',
    bonus: 10,
    players: [
      { nick: 'Specter', name: 'Глеб Данилов', role: 'Дуэлянт', country: 'BY', points: 85, recent: 90 },
      { nick: 'Phantom', name: 'Ева Мороз', role: 'Контроллер', country: 'BY', points: 75, recent: 330 },
      { nick: 'Wisp', name: 'Олег Карпов', role: 'Инициатор', country: 'RU', points: 65, recent: 720 },
      { nick: 'Shade', name: 'Дарья Ветрова', role: 'Страж', country: 'RU', points: 55, recent: 1300 }
    ]
  },
  {
    slug: 'iron-circuit',
    name: 'IRON CIRCUIT',
    tag: 'IC',
    city: 'Нижний Новгород',
    motto: 'Сталь не знает страха.',
    description:
      'Проект с инженерным подходом к игре. Iron Circuit ценят механическую точность, отработанные до автоматизма сетапы и железную дисциплину на тренировках.',
    accentColor: '#60a5fa',
    captain: 'Volt',
    bonus: 5,
    players: [
      { nick: 'Volt', name: 'Кирилл Лавров', role: 'Инициатор', country: 'RU', points: 70, recent: 110 },
      { nick: 'Gear', name: 'Михаил Титов', role: 'Страж', country: 'RU', points: 60, recent: 360 },
      { nick: 'Forge', name: 'Данила Попов', role: 'Дуэлянт', country: 'RU', points: 50, recent: 800 },
      { nick: 'Flint', name: 'Юрий Смирнов', role: 'Контроллер', country: 'UA', points: 40, recent: 1500 }
    ]
  },
  {
    slug: 'data-reapers',
    name: 'DATA REAPERS',
    tag: 'DR',
    city: 'Алматы',
    motto: 'Собираем то, что осталось.',
    description:
      'Молодая и дерзкая команда, которая не боится играть против фаворитов. Data Reapers живут на грани, но именно этот риск делает их опасными в плей-офф.',
    accentColor: '#f87171',
    captain: 'Reaper',
    bonus: 0,
    players: [
      { nick: 'Reaper', name: 'Алишер Нурланов', role: 'Дуэлянт', country: 'KZ', points: 60, recent: 150 },
      { nick: 'Scythe', name: 'Тимур Сериков', role: 'Инициатор', country: 'KZ', points: 50, recent: 420 },
      { nick: 'Hex', name: 'Вера Ильина', role: 'Контроллер', country: 'RU', points: 40, recent: 880 },
      { nick: 'Doom', name: 'Максим Чёрный', role: 'Страж', country: 'RU', points: 30, recent: 1600 }
    ]
  }
]

async function seedSettings() {
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value }
    })
  }
}

/** Games and the first season are catalog data, not demo data. */
async function seedCatalog() {
  for (const game of demoGames) {
    const existing = await prisma.game.findUnique({ where: { slug: game.slug } })
    if (!existing) {
      await prisma.game.create({
        data: {
          ...game,
          logoUrl: `/demo/games/${game.slug}.svg`,
          coverUrl: `/demo/games/${game.slug}-cover.svg`,
          isActive: true
        }
      })
    } else if (!existing.logoUrl || !existing.coverUrl) {
      // Keep admin-uploaded artwork, only fill the gaps left by the migration.
      await prisma.game.update({
        where: { id: existing.id },
        data: {
          logoUrl: existing.logoUrl ?? `/demo/games/${game.slug}.svg`,
          coverUrl: existing.coverUrl ?? `/demo/games/${game.slug}-cover.svg`
        }
      })
    }
  }

  await prisma.season.upsert({
    where: { number: 1 },
    update: {},
    create: {
      number: 1,
      name: 'Сезон 1',
      description: 'Первый сезон лиги.',
      status: 'LIVE',
      isCurrent: true
    }
  })

  // Every catalog game is played in the demo season; the admin can narrow the
  // list later in «Сезоны → Игры сезона».
  const [season, games] = await Promise.all([
    prisma.season.findUnique({ where: { number: 1 }, select: { id: true } }),
    prisma.game.findMany({ select: { id: true } })
  ])
  if (season && games.length > 0) {
    await prisma.seasonGame.createMany({
      data: games.map((game) => ({ seasonId: season.id, gameId: game.id })),
      skipDuplicates: true
    })
  }
}

async function seedDemo() {
  const existing = await prisma.team.count()
  if (existing > 0) {
    console.log(`Seed skipped: ${existing} team(s) already exist.`)
    return
  }

  const game = await prisma.game.findUnique({ where: { slug: 'cs2' } })
  const season = await prisma.season.findUnique({ where: { number: 1 } })
  if (!game || !season) {
    console.log('Seed skipped: games or seasons are missing.')
    return
  }

  const createdTeams = []
  const createdPlayers = []

  for (const [index, team] of demoTeams.entries()) {
    const created = await prisma.team.create({
      data: {
        name: team.name,
        tag: team.tag,
        city: team.city,
        motto: team.motto,
        description: team.description,
        accentColor: team.accentColor,
        captain: team.captain,
        seed: index + 1,
        logoUrl: `/demo/logos/${team.slug}.svg`,
        coverUrl: `/demo/covers/${team.slug}.svg`
      }
    })
    createdTeams.push(created)

    for (const player of team.players) {
      const createdPlayer = await prisma.player.create({
        data: {
          nickname: player.nick,
          fullName: player.name,
          role: player.role,
          country: player.country,
          teamId: created.id,
          photoUrl: `/demo/avatars/${team.slug}-${player.nick.toLowerCase()}.svg`,
          isActive: true
        }
      })
      createdPlayers.push({ ...createdPlayer, points: player.points, recent: player.recent })
    }
  }

  const byTag = Object.fromEntries(createdTeams.map((team) => [team.tag, team]))

  // Player performance points.
  for (const player of createdPlayers) {
    await prisma.pointEvent.create({
      data: {
        amount: player.points,
        category: 'AWARD',
        reason: player.points >= 100 ? 'MVP серии' : 'Индивидуальный вклад',
        seasonId: season.id,
        gameId: game.id,
        playerId: player.id,
        teamId: player.teamId,
        createdAt: minutesAgo(player.recent)
      }
    })
  }

  // Team bonuses.
  for (const team of demoTeams) {
    if (team.bonus > 0) {
      await prisma.pointEvent.create({
        data: {
          amount: team.bonus,
          category: 'BONUS',
          reason: 'Бонус за подготовку состава',
          teamId: byTag[team.tag].id,
          createdAt: minutesAgo(180 + team.bonus * 10)
        }
      })
    }
  }

  // Penalty example.
  await prisma.pointEvent.create({
    data: {
      amount: -10,
      category: 'PENALTY',
      reason: 'Штраф за задержку матча',
      teamId: byTag.IC.id,
      createdAt: minutesAgo(20)
    }
  })

  const now = Date.now()
  const at = (hours) => new Date(now + hours * 60 * 60 * 1000)

  const tournament = await prisma.tournament.create({
    data: {
      seasonId: season.id,
      gameId: game.id,
      name: `${game.name} · ${season.name}`,
      subtitle: 'Плей-офф · путь команд до гранд-финала',
      status: 'LIVE',
      bracketSize: 8,
      winPoints: 3,
      bestOfByDepth: '5,5,3,3,3'
    }
  })

  await prisma.tournamentEntry.createMany({
    data: createdTeams.map((team, index) => ({
      tournamentId: tournament.id,
      teamId: team.id,
      seed: index + 1
    }))
  })

  const qf1 = await prisma.match.create({
    data: {
      tournamentId: tournament.id,
      round: 1,
      slot: 0,
      teamAId: byTag.VR.id,
      teamBId: byTag.DR.id,
      scoreA: 2,
      scoreB: 1,
      status: 'FINISHED',
      winnerId: byTag.VR.id,
      bestOf: 3,
      scheduledAt: at(-28)
    }
  })

  const qf2 = await prisma.match.create({
    data: {
      tournamentId: tournament.id,
      round: 1,
      slot: 1,
      teamAId: byTag.PB.id,
      teamBId: byTag.QE.id,
      scoreA: 0,
      scoreB: 2,
      status: 'FINISHED',
      winnerId: byTag.QE.id,
      bestOf: 3,
      scheduledAt: at(-27)
    }
  })

  await prisma.match.create({
    data: {
      tournamentId: tournament.id,
      round: 1,
      slot: 2,
      teamAId: byTag.NSH.id,
      teamBId: byTag.IC.id,
      scoreA: 1,
      scoreB: 0,
      status: 'LIVE',
      bestOf: 3,
      scheduledAt: at(-1)
    }
  })

  await prisma.match.create({
    data: {
      tournamentId: tournament.id,
      round: 1,
      slot: 3,
      teamAId: byTag.CW.id,
      teamBId: byTag.GP.id,
      status: 'SCHEDULED',
      bestOf: 3,
      scheduledAt: at(3)
    }
  })

  await prisma.match.create({
    data: {
      tournamentId: tournament.id,
      round: 2,
      slot: 0,
      teamAId: byTag.VR.id,
      teamBId: byTag.QE.id,
      status: 'SCHEDULED',
      bestOf: 5,
      scheduledAt: at(26)
    }
  })

  await prisma.match.create({
    data: {
      tournamentId: tournament.id,
      round: 2,
      slot: 1,
      status: 'SCHEDULED',
      bestOf: 5,
      scheduledAt: at(28)
    }
  })

  await prisma.match.create({
    data: {
      tournamentId: tournament.id,
      round: 3,
      slot: 0,
      status: 'SCHEDULED',
      bestOf: 5,
      scheduledAt: at(52)
    }
  })

  await prisma.pointEvent.create({
    data: {
      amount: 3,
      category: 'MATCH',
      reason: 'Победа · ЧЕТВЕРТЬФИНАЛ',
      seasonId: season.id,
      gameId: game.id,
      teamId: byTag.VR.id,
      matchId: qf1.id,
      createdAt: minutesAgo(12)
    }
  })

  await prisma.pointEvent.create({
    data: {
      amount: 3,
      category: 'MATCH',
      reason: 'Победа · ЧЕТВЕРТЬФИНАЛ',
      seasonId: season.id,
      gameId: game.id,
      teamId: byTag.QE.id,
      matchId: qf2.id,
      createdAt: minutesAgo(9)
    }
  })

  console.log(
    `Seeded ${createdTeams.length} teams, ${createdPlayers.length} players, 7 matches and ${demoTeams.length * 4 + 9} point events.`
  )
}

async function main() {
  await seedSettings()
  await seedCatalog()
  const shouldSeedDemo = process.env.SEED_DEMO !== 'false'
  if (shouldSeedDemo) {
    await seedDemo()
  } else {
    console.log('Demo data disabled (SEED_DEMO=false). Settings initialized.')
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
