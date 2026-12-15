# AGENTS.md — NEON LEAGUE

Памятка для AI-агентов и разработчиков, работающих с этим репозиторием. Читай её перед
изменением кода. Пользовательская документация — в `README.md`.

## Что это за проект

**NEON LEAGUE** — турнирный лидерборд для киберспортивного события: публичный экран с
командным и индивидуальным зачётом, страница турнирной сетки плей-офф, каталог команд и
админ-панель. Все изменения из админки мгновенно уходят на экраны зрителей через Socket.IO.

- Язык интерфейса — **русский**. Комментарии в коде — **английский** (так уже принято).
- Один администратор, без регистрации пользователей и ролей.
- Данные — PostgreSQL + Prisma. Никакого внешнего кеша/очередей нет.

## Самое важное (TL;DR)

1. Next.js 15 App Router + React 19 + строгий TypeScript. Серверные компоненты читают данные
   напрямую из `src/lib/*`, клиентские — через SWR.
2. Приложение запускается **только через `server.mjs`** (`npm run dev` / `npm start`), потому
   что Socket.IO живёт в том же HTTP-сервере. `next start` без сокет-сервера сломает realtime.
3. После любой мутации в админском API вызывай `broadcast('<resource>')` из `@/lib/realtime`.
4. Каждый админский route handler обязан начинаться с `adminGuard()`.
5. Меняешь схему Prisma — создавай миграцию (`npx prisma migrate dev --name ...`), не правь
   уже применённые миграции.
6. Перед сдачей: `npm run typecheck` и, если менял сборку/конфиги, `npm run build`.
   Тестов и рабочего ESLint в проекте нет (см. «Проверки»).
7. Код без точек с запятой, одинарные кавычки, 2 пробела, импорты через `@/...`.

## Стек

| Слой | Технологии |
| --- | --- |
| UI | Next.js 15.5 (App Router), React 19, TypeScript 5.9 (strict), Tailwind CSS 3.4, lucide-react |
| Данные на клиенте | SWR 2 (`fallbackData` + `refreshInterval`) |
| Realtime | Socket.IO 4, кастомный сервер `server.mjs` |
| API | Next.js Route Handlers, zod 4, jose (JWT) |
| БД | PostgreSQL 16, Prisma 6 |
| Деплой | Docker multi-stage, Docker Compose |

## Быстрые команды

```bash
npm install            # postinstall автоматически делает prisma generate
npm run dev            # node server.mjs — Next + Socket.IO в dev-режиме
npm run build          # prisma generate && next build
npm start              # NODE_ENV=production node server.mjs
npm run typecheck      # tsc --noEmit (главная проверка типов)
npm run db:push        # prisma db push (быстро, без миграции)
npm run db:migrate     # prisma migrate dev (создать миграцию)
npm run db:seed        # node prisma/seed.mjs (идемпотентно)
npm run db:studio      # Prisma Studio
```

Docker:

```bash
cp .env.example .env
docker compose up -d --build
docker compose logs -f app
docker compose down        # остановить
docker compose down -v     # остановить и удалить БД и uploads
```

В контейнере `docker-entrypoint.sh` сам делает `prisma migrate deploy` и идемпотентный сид,
затем запускает `node server.mjs`.

## Переменные окружения

Шаблон — `.env.example`. В Next.js переменные читаются из `.env` (загружается и в `server.mjs`
через `@next/env`).

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `DATABASE_URL` | — | Строка подключения PostgreSQL (обязательна) |
| `AUTH_SECRET` | dev-секрет в коде | Подпись JWT-cookie; **обязательно менять в проде** |
| `ADMIN_USERNAME` | `admin` | Логин администратора |
| `ADMIN_PASSWORD` | `neon-admin` | Пароль администратора |
| `COOKIE_SECURE` | `NODE_ENV === 'production'` | Флаг `Secure` у cookie |
| `UPLOAD_DIR` | `./data/uploads` | Каталог загруженных изображений |
| `NEXT_PUBLIC_APP_NAME` | `NEON LEAGUE` | Название в `<title>` |
| `SEED_DEMO` | `true` | Демо-данные при сиде |
| `APP_PORT` | `3000` | Порт приложения на `127.0.0.1` (снаружи — Caddy) |
| `DYNV6_TOKEN` | — | HTTP-токен dynv6 для сервиса `ddns` |
| `DDNS_HOSTNAME` | `neon-league.v6.navy` | Домен для ddclient |
| `DDNS_INTERVAL` | `300` | Интервал обновления IP, сек |
| `SITE_ADDRESS` | `neon-league.v6.navy` | Домен для Caddy (HTTPS) |
| `COMPOSE_PROFILES` | — | `ddns,https` включает домен и Caddy |
| `PORT` / `HOSTNAME` | `3000` / `0.0.0.0` | Порт и адрес `server.mjs` |

Секрет можно сгенерировать: `openssl rand -base64 48`.

## Архитектура и поток данных

```
Браузер
  ├─ HTTP ──> server.mjs (Node http) ──> Next.js App Router
  │                                        ├─ Server Components (SSR, прямые вызовы lib)
  │                                        └─ Route Handlers (/api/*)
  └─ WS ────> Socket.IO (в том же server.mjs)
                 └─ globalThis.__neonIO.emit('neon:update', ...)
```

- **Публичные страницы** — серверные компоненты: вызывают `getLeaderboardData()`,
  `getTournamentData()`, `getSettings()` и отдают данные клиентскому компоненту как
  `initialData`. Клиент дальше обновляет их через SWR (polling 15–20 с) и мгновенно — по
  событию сокета.
- **Админка** — серверные страницы-обёртки + клиентские формы/таблицы, которые ходят в
  `/api/admin/*` и вызывают `mutate()` после успешной мутации. Обёртки могут читать `prisma`
  напрямую для первичных данных (например, `admin/(panel)/teams/page.tsx`).
- **Realtime** — сервер после записи в БД вызывает `broadcast(resource)`. Клиентский
  `RealtimeProvider` (`src/components/realtime-provider.tsx`) на событие `neon:update`
  делает `mutate(() => true)`, то есть ревалидирует все SWR-ключи.
- **Сокет-сервер** кладёт экземпляр `io` в `globalThis.__neonIO`; `broadcast()` в route
  handler видит его же process-global. Поэтому приложение обязано быть одним Node-процессом.

## Структура проекта

```text
prisma/
  schema.prisma              # Team, Player, PointEvent, Tournament, Match, Setting
  migrations/                # SQL-миграции (применяются автоматически в Docker)
  seed.mjs                   # идемпотентный демо-сид
src/
  app/
    layout.tsx               # html, шрифты, тема, метаданные
    globals.css              # CSS-переменные тем + @layer components
    (site)/                  # публичные страницы: /, /teams, /tournament
    admin/(auth)/login/      # страница входа (без сайдбара)
    admin/(panel)/           # админка: обзор, teams, players, points, tournament, games, seasons, settings
    api/
      auth/                  # login, logout, me
      public/                # leaderboard, tournament, catalog, settings
      admin/                 # CRUD команд/игроков/баллов/игр/сезонов, турнир, матчи, настройки, upload
      uploads/[...path]/     # отдача файлов из UPLOAD_DIR
      health/                # проверка БД + realtime
  components/
    *.tsx                    # публичный UI: экран лидерборда, сетка, команды, шапка, футер
    scope-switcher.tsx       # переключатель сезона и игры
    admin/                   # админ-формы, таблицы, навигация, загрузка изображений
  lib/
    prisma.ts                # singleton PrismaClient
    auth.ts                  # JWT, cookie, adminGuard, проверка логина/пароля
    api.ts                   # apiError / parseJson / serverError
    schemas.ts               # все zod-схемы валидации
    admin-data.ts            # маппинг zod-входа в данные Prisma
    catalog.ts               # игры, сезоны, resolveScope, ensureDefaultScope
    leaderboard.ts           # расчёт зачёта и статистики в разрезе сезона/игры
    tournament.ts            # генерация/пересчёт сетки по участникам, обновление матчей
    settings.ts              # настройки события (key/value + дефолты)
    season-games.ts          # нормализация и синхронизация игр сезона
    realtime.ts              # broadcast()
    types.ts                 # типы DTO для клиента
    uploads.ts               # MIME-таблицы и uploadDir()
    utils.ts                 # cn, форматирование чисел/дат, цвета
  middleware.ts              # защита /admin/*
server.mjs                   # Next request handler + Socket.IO + graceful shutdown
docker/ddclient/             # образ ddclient (dynv6 DDNS), конфиг из env при старте
docker/caddy/Caddyfile       # HTTPS reverse proxy для публичного домена
scripts/generate-demo-assets.mjs  # генерация SVG-логотипов/обложек игр и команд в public/demo
public/demo/                 # демо-ассеты (avatars, covers, logos)
data/uploads/                # локальные загрузки (в git не попадает)
docs/                        # API.md и скриншоты для README (docs/screenshots)
```

## Модель данных (`prisma/schema.prisma`)

- **Game** — дисциплина лиги: `name`, `shortName`, `slug` (уникален), `description`, `logoUrl`,
  `coverUrl`, `accentColor`, `isActive`, `sortOrder`.
- **Season** — сезон: `number` (уникален), `name`, `description`, `status`
  (`DRAFT` | `LIVE` | `FINISHED`), `startsAt`, `endsAt`, `isCurrent`.
- **SeasonGame** — список игр, которые проводятся в сезоне (`seasonId`, `gameId` — PK).
  Задаёт фильтры игр на публичных экранах и игры, доступные для создания турнира. Пустой
  список трактуется как «все игры каталога».
- **Tournament** — принадлежит паре сезон × игра (`seasonId`, `gameId`), уникальной в рамках
  сезона. Имя, подзаголовок, `status`, `bracketSize`, `winPoints`, `bestOfByDepth`, `prizePool`
  (пусто = показывается фонд события из `Setting.prizePool`), `apiEnabled`, `championPoints`,
  `playerWinPoints`, `playerKillPoints`, `playerAssistPoints`, `playerDeathPoints`,
  `playerMvpPoints`.
- **TournamentEntry** — состав участников конкретного турнира: `(tournamentId, teamId)` — PK,
  `seed` уникален внутри турнира. Источник истины для посева в сетке. `Team.seed` — глобальный
  запасной посев команды.
- **Team** — название, тег (уникальность проверяется в API), город, девиз, описание, логотип,
  обложка, акцентный цвет (`#rrggbb`), капитан (`captain` строка + `captainPlayerId` на игрока
  состава), `seed`, `socials` (JSON). Связи: `players`, `pointEvents`, `entries`, матчи как
  TeamA/TeamB/Winner.
- **Player** — никнейм, ФИО, роль, страна, фото, `isActive`, `teamId` (`onDelete: SetNull`),
  `accounts` (игровые аккаунты).
- **PlayerAccount** — внешний игровой ID игрока в рамках игры (`gameId` + `externalId`,
  уникально; один аккаунт на игру у игрока). Для CS — SteamID64, для Minecraft — UUID/ник;
  допускается произвольный согласованный с сервером ID. Поле необязательное: при отсутствии
  аккаунта интеграция принимает статистику по `playerId` (ID игрока на сайте) или `nickname`
  из состава матча.
- **ApiClient** — токен игрового сервера: имя, `gameId`, `tokenHash` (SHA-256, plaintext
  показывается один раз), `isActive`, `lastUsedAt`. Привязан к одной игре.
- **PointEvent** — запись начисления: `amount` (может быть отрицательным), `reason`,
  `category` (`AWARD` | `BONUS` | `PENALTY` | `MATCH`), `seasonId` (**обязателен**),
  `gameId` (NULL = общесезонное начисление), `teamId`, `playerId`, `matchId`, `dedupeKey`.
  - `matchId` **не уникален**: на один матч может быть несколько автобаллов (команда, игроки,
    чемпион). Уникальность автоматических событий держится на `dedupeKey`
    (`match-team:<id>`, `match-player:<id>:<playerId>`, `match-champion:<id>`); ручные
    начисления имеют `matchId = null` и `dedupeKey = null`.
  - Команда фиксируется в событии: перевод игрока не переписывает историю.
- **Match** — `round`, `slot`, участники `teamAId`/`teamBId`, счёт, `winnerId`, `status`
  (`SCHEDULED` | `LIVE` | `FINISHED`), `isBye`, `bestOf`, `scheduledAt`, `sideDraw` (JSON
  жеребьёвки CT/T по картам), `apiClientId`, `startedAt`, `finishedAt`, `lastSeenAt`.
  - Уникальный ключ `(tournamentId, round, slot)`.
  - `onDelete: Cascade` от турнира; команды — `SetNull`.
- **MatchMap** — результат карты от API: `(matchId, mapNumber)` уникален, `mapName`,
  `scoreA`/`scoreB`, `sideA`/`sideB`. Каскадно удаляется с матчем.
- **MatchPlayerStat** — статистика игрока за карту: `(matchId, mapNumber, playerId)`
  уникален, `teamId`, `kills`, `deaths`, `assists`, `mvp`, `extra` (JSON).
- **Setting** — key/value для текстов события; дефолты в `src/lib/settings.ts`.

Правило: **не храни вычисленные суммы/ранги в БД** — они считаются на лету в
`getLeaderboardData()`. Так нет рассинхронизации.

## Логика зачёта и турнира

### Баллы

- Командный зачёт = сумма `PointEvent.amount` по `teamId`; индивидуальный — по `playerId`.
- Зачёт всегда считается в разрезе сезона (`seasonId`) и, если выбрана игра, — по `gameId`.
  События с `gameId = NULL` общесезонные и попадают только в режим «Все игры».
- `getLeaderboardData({ seasonId, gameId })` в `src/lib/leaderboard.ts` фильтрует команды по
  участникам турниров сезона/игры и по событиям; `includeAllTeams` отключает фильтр (админка
  и публичный архив `/teams`).
- `gain` = сумма событий за последние 24 часа в том же разрезе.
- Ранги: сортировка по сумме, при равенстве — по имени/никнейму; одинаковые суммы получают
  одинаковый ранг, следующий ранг идёт через пропуск (1, 1, 3).
- Автобаллы создаются в `recomputeBracket()` (через `syncTournamentAwards`): командные за
  победу в матче, бонус за победу в турнире и индивидуальные игрокам по статистике карт и
  коэффициентам турнира. `category: 'MATCH'`, привязка через `dedupeKey`. Отмена/изменение
  результата или настроек начисления обновляет или удаляет события.
- Ручные начисления нельзя удалить, если у них есть `matchId`: API вернёт 409 и попросит
  изменить результат матча.

### Сетка

- Размер 2/4/8/16/32. Посев берётся из `TournamentEntry.seed` (порядок выбора в админке);
  при дырах команды добираются в свободные слоты по порядку. Стандартный порядок сидов даёт
  `seedOrder()`.
- В сетку попадают только команды, отмеченные участниками турнира. `generateBracket()` читает
  `TournamentEntry`, а не всех команд БД.
- `getTournamentPageData()` и `createTournament()` учитывают `SeasonGame`: сезон показывает
  только свои игры, а турнир можно создать лишь для игры из списка сезона (пустой список —
  все игры). `resolveScope()` также фильтрует `scope.games` по сезону.
- Архивный сезон (`Season.status = FINISHED`) закрыт для новых турниров и сеток:
  `createTournament()` и `generateBracket()` бросают ошибку, а кнопки «Создать турнир» и
  «Сформировать сетку» в админке заблокированы.
- Первый раунд заполняется командами; BYE возможны только в первом раунде (один участник —
  автопроход, пустой слот помечается как завершённый «мёртвый» BYE).
- `recomputeBracket()` — главный инвариант:
  - победители протаскиваются в следующий раунд;
  - если изменился участник, матч и вся ветка ниже сбрасываются;
  - если оба матча-фидера завершены, но пришла одна команда — автопроход;
  - пересоздаёт/обновляет/удаляет автобаллы;
  - финал с победителем переводит турнир в `FINISHED`, иначе возвращает `LIVE`.
- `updateMatch()` валидирует счёт (нельзя ничью, нужны оба счёта), `bestOf` (1/3/5/7),
  запрещает команду против самой себя, переводит `DRAFT` → `LIVE` после первого
  LIVE/FINISHED матча. Он общий для ручного управления и приёма результатов API.
- `recomputeBracket()` также поддерживает `sideDraw` (случайные CT/T по картам для матчей с
  обеими командами; ручная перегенерация в админке) и синхронизирует все автобаллы.
- `generateBracket()` и `resetBracket()` удаляют матчи и **автоматические турнирные** баллы
  (`PointEvent` с `matchId`), но сохраняют ручные начисления и профили команд.
- Изменение состава участников в API турнира сбрасывает матчи и автобаллы, чтобы в сетке не
  остались команды, которых больше нет в списке.
- При изменении `winPoints` или коэффициентов начисления игрокам существующая сетка
  пересчитывается; при изменении форматов раундов пересоздаются жеребьёвки сторон.
- Один турнир на пару сезон × игра (`@@unique([seasonId, gameId])`); `createTournament()`
  создаёт его с полным списком команд, администратор снимает лишние.

## Авторизация и безопасность

- Один админ; логин/пароль — из env, сравнение через `timingSafeEqual` по SHA-256.
- Успешный вход: JWT (HS256, 7 дней) в httpOnly-cookie **`neon_admin`**, `sameSite: lax`,
  `secure` по `COOKIE_SECURE`/production.
- Защита в несколько слоёв:
  - `src/middleware.ts` — редирект неавторизованных с `/admin/*` на `/admin/login?next=...`,
    авторизованных с `/admin/login` — на `/admin`.
  - `src/app/admin/(panel)/layout.tsx` — серверная проверка `isAdmin()` с `redirect`.
  - `adminGuard()` в каждом админском route handler — 401 JSON.
- Login rate limit — in-memory по IP (10 попыток / 10 минут) + задержка 350 мс на неудачу.
  При нескольких инстансах лимит будет у каждого свой.
- Не логировать пароли/секреты. Не отдавать `AUTH_SECRET` на клиент (никаких `NEXT_PUBLIC_`).
- Загрузки: только изображения PNG/JPEG/WEBP/GIF/AVIF, до 6 МБ, имя генерируется
  (`timestamp-uuid.ext`), при отдаче проверяется, что путь не выходит за `UPLOAD_DIR`.

## Realtime

- Сервер: `server.mjs` создаёт `io` с путём `/socket.io`, кладёт в `globalThis.__neonIO`,
  при коннекте шлёт `neon:connected`.
- Клиент: `RealtimeProvider` подписан на `neon:connected`, `neon:update`,
  `connect`/`disconnect`/`connect_error`. Он оборачивает только публичный layout
  (`src/app/(site)/layout.tsx`); админка сокет не слушает и живёт на SWR-polling’е +
  локальном `mutate()` после своих запросов.
- `broadcast(resource)` шлёт `neon:update` с `{ resource, at }`.
  Ресурсы: `leaderboard`, `teams`, `players`, `points`, `tournament`, `games`, `seasons`,
  `settings`, `all`.
- Сейчас клиент не фильтрует по `resource` — ревалидирует всё. Если добавишь новый ресурс,
  добавь его в union-тип в `realtime.ts` и вызывай broadcast после мутации.
- Резервный polling в SWR остаётся обязательным: он спасает, если сокет недоступен.

## API

Все ответы API — JSON с ошибкой вида `{ "error": "текст" }` и осмысленным HTTP-статусом
(исключение — бинарная отдача `/api/uploads/*`). Валидация — zod-схемы из
`src/lib/schemas.ts` через `parseJson()`.

Публичные:

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/public/leaderboard?season=&game=` | Зачёт, статистика, лента, турнир в разрезе сезона/игры |
| `GET` | `/api/public/tournament?season=&game=` | Сетка, раунды, участники, чемпион |
| `GET` | `/api/public/catalog` | Игры и сезоны |
| `GET` | `/api/public/settings` | Настройки события |
| `GET` | `/api/health` | БД + доступность realtime |

Авторизация:

| Метод | Путь | Назначение |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Вход, ставит cookie |
| `POST` | `/api/auth/logout` | Выход, чистит cookie |
| `GET` | `/api/auth/me` | Текущая сессия |

Админские (все требуют cookie `neon_admin`):

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET/POST` | `/api/admin/teams` | Список / создание команды |
| `PATCH/DELETE` | `/api/admin/teams/:id` | Изменение / удаление |
| `GET/POST` | `/api/admin/players` | Список / создание игрока |
| `PATCH/DELETE` | `/api/admin/players/:id` | Изменение / удаление |
| `GET/POST` | `/api/admin/points` | История (200, фильтры `season`/`game`) / ручное начисление |
| `DELETE` | `/api/admin/points/:id` | Отмена ручного начисления |
| `GET/POST` | `/api/admin/games` | Список / создание игры |
| `PATCH/DELETE` | `/api/admin/games/:id` | Изменение / удаление (409 при наличии данных) |
| `GET/POST` | `/api/admin/seasons` | Список / создание сезона |
| `PATCH/DELETE` | `/api/admin/seasons/:id` | Изменение, текущий сезон / удаление (409 при данных) |
| `GET/POST/PATCH` | `/api/admin/tournament` | Чтение, создание (сезон + игра), параметры и участники |
| `POST` | `/api/admin/tournament/generate` | Сформировать сетку (тело `{ tournamentId }`) |
| `POST` | `/api/admin/tournament/reset` | Сбросить сетку (тело `{ tournamentId }`) |
| `PATCH` | `/api/admin/matches/:id` | Счёт, статус, участники, формат, время |
| `POST` | `/api/admin/matches/:id/draw` | Перегенерировать жеребьёвку сторон (до старта) |
| `POST` | `/api/admin/matches/:id/release` | Освободить матч от игрового сервера |
| `GET/POST` | `/api/admin/api-clients` | Список / создание ключа игрового сервера |
| `PATCH/DELETE` | `/api/admin/api-clients/:id` | Отзыв/включение / удаление ключа |
| `GET/PATCH` | `/api/admin/settings` | Настройки события |
| `POST` | `/api/admin/upload` | Загрузка изображения (multipart `file`) |
| `POST` | `/api/admin/uploads/cleanup` | Удаление файлов из `UPLOAD_DIR` без ссылок в БД |
| `GET` | `/api/uploads/[...path]` | Отдача файла из `UPLOAD_DIR` |

Интеграционный API для игровых серверов (авторизация `Authorization: Bearer <токен>`,
`apiClientGuard()`, ключи привязаны к игре; полное описание — `docs/API.md`):

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/integration/v1/me` | Проверка токена и игры |
| `GET` | `/api/integration/v1/matches?status=ready\|live\|mine\|finished\|all` | Список матчей игры |
| `GET` | `/api/integration/v1/matches/:id` | Полное состояние матча |
| `POST` | `/api/integration/v1/matches/:id/claim` | Закрепить матч и получить конфиг |
| `POST` | `/api/integration/v1/matches/:id/heartbeat` | Отметка связи сервера |
| `POST` | `/api/integration/v1/matches/:id/release` | Освободить матч до отправки карт |
| `POST` | `/api/integration/v1/matches/:id/maps/:mapNumber` | Результат карты + статистика игроков |

Интеграция доступна только для турниров с `apiEnabled = true`, результаты обрабатываются
через `src/lib/integration.ts` и общий `updateMatch`/`recomputeBracket`. При ошибке
интеграции отдавай `IntegrationError`-статус через `apiError`.

Правила добавления эндпоинта:

```ts
// src/app/api/admin/<thing>/route.ts
import { NextResponse } from 'next/server'
import { adminGuard } from '@/lib/auth'
import { parseJson, serverError } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { broadcast } from '@/lib/realtime'
import { thingSchema } from '@/lib/schemas'

export async function POST(request: Request) {
  const guard = await adminGuard()
  if (guard) return guard

  const parsed = await parseJson(request, thingSchema)
  if (parsed.error) return parsed.error

  try {
    const created = await prisma.thing.create({ data: parsed.data })
    broadcast('all')
    return NextResponse.json({ thing: created }, { status: 201 })
  } catch (error) {
    return serverError(error)
  }
}
```

- В Next 15 динамические параметры — **Promise**: `type Params = { params: Promise<{ id: string }> }`
  и `const { id } = await params`. Так же в страницах `[id]/page.tsx`.
- Доменные ошибки (например, «нельзя завершить матч») возвращай через `apiError(message, 400)`,
  неожиданные — через `serverError(error)` (он логирует и отдаёт 500).
- Публичные страницы и API с данными помечай `export const dynamic = 'force-dynamic'`;
  `/api/public/leaderboard` дополнительно отдаёт `Cache-Control: no-store`.
- После успешной мутации: `broadcast('teams' | 'players' | 'points' | 'tournament' | 'settings')`.

## UI, стили и темы

- Дизайн — тёмный «неоновый» киберспорт-стиль: фон `void/abyss/panel`, акценты `cyan`
  (основной), `magenta`, `lime`, `rose`, `amber`. Используй существующие токены, не хардкодь
  новые hex без причины.
- Все цвета — через CSS-переменные в `src/app/globals.css` и маппинг в `tailwind.config.ts`.
  Темы переключаются атрибутом `data-theme="dark|light"` на `<html>`; выбор хранится в
  `localStorage` под ключом `neon-league-theme` (скрипт в `app/layout.tsx`).
- Шрифты: `font-display` — Orbitron (кириллица — `Russo One`), `font-sans` и `font-mono` —
  `JetBrains Mono` (подключены локально через `@fontsource`). Основной текст моноширинный
  намеренно: одна семья для латиницы и кириллицы, иначе шрифты в интерфейсе расходятся.
  Orbitron содержит только латиницу, поэтому кириллические заголовки подхватывает
  `Russo One` через `unicode-range`-сабсет. Типографика — uppercase + tracking для
  техничных подписей.
- Готовые классы из `globals.css`: `.container-wide`, `.panel`, `.panel-solid`, `.panel-hover`,
  `.hud-corners`, `.cyber-clip`, `.eyebrow`, `.label`, `.input`, `.select`, `.textarea`, `.btn`,
  `.btn-primary`, `.btn-solid`, `.btn-ghost`, `.btn-danger`, `.table-head`, `.status-dot`,
  `.live-dot`, `.glow-text`, `.divider-gradient`, `.noise`, `.scrollbar-thin`. Переиспользуй их
  вместо копирования длинных Tailwind-цепочек.
- Иконки — только `lucide-react`. Никаких сторонних UI-китов.
- Формы и интерактив — клиентские компоненты (`'use client'`), обёрнутые серверными
  страницами. Данные передавай через props + SWR `fallbackData`.
- Числа/даты форматируй через `src/lib/utils.ts` (`fmtNumber`, `fmtSigned`, `fmtDate`,
  `plural`, `relativeTime`) — локаль `ru-RU`.
- Все пользовательские строки — на русском; технические ярлыки/eyebrow могут быть
  англоязычными (`control deck // overview`).
- Не используй `next/image` для внешних URL: `images.unoptimized: true`, домены не настроены.
  Для загруженных картинок используй обычный `<img>`/CSS и `isSafeImageUrl()`.

## Соглашения по коду

- Форматирование: **без точек с запятой**, одинарные кавычки, 2 пробела, trailing comma в
  многострочных литералах. Следуй стилю соседних файлов.
- Импорты — абсолютные через `@/*` (`@/lib/prisma`, `@/components/...`).
- Файлы компонентов — `kebab-case.tsx`, утилиты и модули — `camelCase.ts`.
- TypeScript strict: избегай `any`; для DTO используй типы из `src/lib/types.ts`.
- Валидация входа — только zod-схемы; не дублируй проверки в компонентах, кроме UX-подсказок.
- Обработка ошибок API — `parseJson` → `apiError` / `serverError`.
- Prisma — только через singleton `import { prisma } from '@/lib/prisma'`. Не создавай
  `new PrismaClient()` в рантайме приложения (в скриптах/сиде — можно).
- Серверные модули с `node:`-импортами не должны попадать в клиентские компоненты.
- Комментарии — по-английски и только там, где логика неочевидна (см. `tournament.ts`).
- Не добавляй зависимости без необходимости; проект намеренно минималистичен.

## Работа с БД и сидом

- Изменение схемы: правь `prisma/schema.prisma` → `npx prisma migrate dev --name <name>` →
  `npx prisma generate`. Для быстрых локальных экспериментов допустим `npm run db:push`,
  но в коммит должна попасть миграция.
- Применённые миграции в `prisma/migrations/` не редактируй — создавай новую.
- Сид (`prisma/seed.mjs`) должен оставаться **идемпотентным**: контейнер запускает его при
  каждом старте. Сейчас он выходит, если команды уже есть; настройки апсертятся.
- Демо-данные: 8 команд, 32 игрока, сетка, история баллов. Отключаются `SEED_DEMO=false`
  только на пустой базе.
- `scripts/generate-demo-assets.mjs` перегенерирует SVG в `public/demo` (запуск вручную:
  `node scripts/generate-demo-assets.mjs`); в `package.json` скрипта нет.

## Загрузки файлов

- `POST /api/admin/upload`, multipart, поле `file`, лимит 6 МБ, MIME-белый список.
- Файлы лежат в `UPLOAD_DIR` (в Docker — bind-mount `./data/uploads` → `/data/uploads`,
  файлы видны с хоста).
- Возвращается `{ url: "/api/uploads/<filename>" }`; этот URL можно сохранять в
  `logoUrl`/`coverUrl`/`photoUrl`.
- `GET /api/uploads/[...path]` защищён от path traversal и отдаёт только известные
  расширения с `Cache-Control: immutable`.
- Старые сгенерированные/заменённые файлы остаются на диске. Чистильщик —
  `POST /api/admin/uploads/cleanup` (кнопка в «Настройки → Обслуживание»),
  `src/lib/uploads-cleanup.ts`: удаляет файлы, на которые не ссылаются
  `Team.logoUrl/coverUrl`, `Player.photoUrl`, `Game.logoUrl/coverUrl` и настройки;
  файлы моложе часа пропускает (могут быть ещё не сохранены из формы).
- В `next.config.mjs` включён `images.unoptimized` и лимит body 10 МБ.

## Docker и эксплуатация

- Multi-stage `Dockerfile`: `deps` (`npm ci`) → `prod-deps` (`npm prune --omit=dev` +
  `prisma generate`, зависит только от lockfile и схемы) и `builder` (`next build`) →
  `runner` (non-root `node`).
- `npm`-стор и `.next/cache` живут в BuildKit cache mounts (`--mount=type=cache`), поэтому
  повторная сборка после правки кода не перекачивает пакеты и не пересобирает всё с нуля,
  а слой `node_modules` переиспользуется между сборками (меняется только `.next`).
  Prisma-движки генерируются в `prod-deps`, так что `prisma migrate deploy` при старте
  контейнера работает без сети.
- В runner копируются `.next`, `public`, `prisma`, `server.mjs`, `docker-entrypoint.sh`.
- Entrypoint: `prisma migrate deploy` → идемпотентный сид → `exec` CMD (`node server.mjs`).
- Compose: сервис `db` (PostgreSQL 16, healthcheck) и `app` (зависит от здоровой БД,
  healthcheck на `/api/health`). Volume: `neon_db`; uploads — bind-mount `./data/uploads`.
- Сервис `ddns` (профиль `ddns`, образ `docker/ddclient/`) держит A-запись бесплатного
  домена dynv6 актуальной. Конфиг ddclient генерируется из `DYNV6_TOKEN`/`DDNS_HOSTNAME`
  при старте; токен в образ не попадает. DynDNS-API dynv6 обновляет только IPv4.
  Профили включаются строкой `COMPOSE_PROFILES=ddns,https` в `.env` или флагами
  `docker compose --profile ddns --profile https`.
- Сервис `caddy` (профиль `https`, `docker/caddy/Caddyfile`) публикует приложение на
  80/443, автоматически выпускает сертификат Let's Encrypt и проксирует WebSocket.
  `app` слушает только `127.0.0.1:APP_PORT`, наружу торчит Caddy. Для сертификата порты
  80/443 должны быть доступны из интернета; за CGNAT/NAT нужен проброс или туннель.
- Сертификат хранится в volume `caddy_data`, конфиг — `caddy_config`.
- Приложение stateful из-за Socket.IO и in-memory rate limit: масштабирование в несколько
  реплик потребует sticky sessions и внешнего адаптера Socket.IO (сейчас не настроено).

## Проверки перед сдачей

```bash
npm run typecheck   # обязательно
npm run build       # если менял роутинг, конфиги, серверные границы
```

- Автотестов нет: нет Jest/Vitest/Playwright и нет test-скрипта.
- ESLint не установлен; `npm run lint` (`next lint`) в текущем состоянии не заработает.
  Не добавляй lint-конфиг без запроса.
- Ручной smoke-check: `npm run dev` → `/`, `/teams`, `/tournament`, `/admin` (логин),
  изменить баллы/матч и убедиться, что публичная страница обновилась без перезагрузки.
- Для `npm run build` живая БД не нужна: страницы помечены `force-dynamic`, Prisma-клиент
  только генерируется. `DATABASE_URL` обязателен в рантайме.

## Частые задачи

**Добавить публичную страницу**
1. Создай `src/app/(site)/<route>/page.tsx` (серверный компонент).
2. Прочитай данные из `src/lib/*` и передай в клиентский компонент.
3. Добавь `export const dynamic = 'force-dynamic'` и `metadata`.
4. Ссылку — в `site-header.tsx` / `site-footer.tsx`.

**Добавить поле в сущность**
1. Поле в `prisma/schema.prisma` + миграция.
2. Правило в `src/lib/schemas.ts` (zod).
3. Маппинг в `src/lib/admin-data.ts` (если это команда/игрок).
4. Вывод в форме (`components/admin/*-form.tsx`) и в публичном UI/типах.
5. Проверь `src/lib/types.ts`, если поле уходит на клиент.

**Добавить игру или сезон**
- Игры правятся в `/admin/games` (`gameSchema`, `gameData`), сезоны — в `/admin/seasons`
  (`seasonSchema`, `seasonData`). Текущий сезон ровно один: API снимает флаг с остальных.
- Игры сезона отмечаются в форме сезона (`gameIds`) и хранятся в `SeasonGame`. `PATCH`
  заменяет список целиком; игру с уже созданными турнирами или начислениями убрать нельзя
  (409).
- Новая игра не добавляется автоматически в существующие сезоны — отметьте её в нужных
  сезонах на странице «Сезоны».
- Удаление игры/сезона с турнирами или начислениями возвращает 409 — сначала уберите данные.
- После изменения `gameIds` публичные фильтры и доступные для турнира игры меняются сразу.

**Добавить realtime-ресурс**
1. Расширь union `RealtimeResource` в `src/lib/realtime.ts`.
2. Вызови `broadcast('<resource>')` после мутации в API.
3. Убедись, что клиентский SWR-ключ ревалидируется (сейчас — все ключи).

**Поправить подсчёт баллов**
- Только `src/lib/leaderboard.ts` (чтение) и `src/lib/tournament.ts` (`recomputeBracket`,
  автобаллы). Не создавай параллельный расчёт на клиенте.

## Подводные камни

- Запуск через `next start`/`next dev` без `server.mjs` — нет Socket.IO, `broadcast()` молча
  ничего не делает (`globalThis.__neonIO` отсутствует), экраны обновляются только polling’ом.
- Забытый `adminGuard()` = открытый админский API. Middleware защищает только страницы,
  не `/api/admin/*`.
- Забытый `broadcast()` = данные в БД обновились, а экраны «застыли» до polling’а.
- Прямое редактирование автобаллов (`PointEvent` с `dedupeKey`/`matchId`) ломает
  идемпотентность — меняй результат через `updateMatch()` или настройки турнира.
- Не делай `matchId` уникальным: на один матч приходится несколько автобаллов (команда,
  игроки, чемпион); уникальность держится на `dedupeKey`.
- `generateBracket()`/`resetBracket()` удаляют матчи каскадом; автобаллы удаляются до матчей
  явно. Не меняй порядок операций в транзакции без понимания.
- Ничья в завершённом матче запрещена; для BYE счёт должен быть `null`.
- `params` в Next 15 — Promise; синхронное обращение к `params.id` — ошибка типов/рантайма.
- `searchParams` в страницах Next 15 тоже Promise — жди его перед чтением `season`/`game`.
- `PointEvent.seasonId` обязателен: любое новое начисление должно получить сезон (API берёт
  текущий, если не передан). `gameId = NULL` — общесезонное начисление, видно только в
  режиме «Все игры».
- Турнир уникален для пары сезон × игра, `ensureTournament()` больше нет: используй
  `createTournament(seasonId, gameId)` или `getTournamentPageData({ seasonId, gameId })`.
- Сетка строится по `TournamentEntry`; если добавил команду в БД, её нужно отметить в
  карточке турнира, иначе в сетку она не попадёт.
- Список игр сезона (`SeasonGame`) фильтрует публичный переключатель игр. Добавил игру в
  каталог — отметь её в нужных сезонах, иначе она не появится в фильтрах этих сезонов.
- Игру, по которой в сезоне уже есть турнир или начисления, нельзя убрать из сезона (API
  вернёт 409) — сначала удалите эти данные.
- Удаление игры/сезона с данными запрещено API (409) намеренно — не обходи проверку в БД.
- Клиентские компоненты не должны импортировать `@/lib/prisma`, `@/lib/auth` (там `next/headers`)
  или что-либо с `node:*`.
- При смене `winPoints` на уже сформированной сетке нужен пересчёт — API это делает, но
  прямые правки в БД обойдут пересчёт.
- `next.config.mjs` не настраивает домены изображений — используй `unoptimized`/`<img>`.

## Полезные ссылки внутри репозитория

- Пользовательские инструкции и API-таблица — `README.md`.
- Схема БД — `prisma/schema.prisma`.
- Главные правила турнира — `src/lib/tournament.ts`.
- Главные правила зачёта — `src/lib/leaderboard.ts`.
- Стили и темы — `src/app/globals.css`, `tailwind.config.ts`.
- Realtime — `server.mjs`, `src/lib/realtime.ts`, `src/components/realtime-provider.tsx`.
