-- Games (disciplines) and seasons become first-class entities.
-- Every tournament now belongs to (season, game); points are scoped to a season
-- and optionally tagged with a game.

-- CreateEnum
CREATE TYPE "SeasonStatus" AS ENUM ('DRAFT', 'LIVE', 'FINISHED');

-- CreateTable
CREATE TABLE "Game" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "logoUrl" TEXT,
    "coverUrl" TEXT,
    "accentColor" TEXT NOT NULL DEFAULT '#22d3ee',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Game_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Season" (
    "id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "SeasonStatus" NOT NULL DEFAULT 'DRAFT',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Season_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentEntry" (
    "tournamentId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "seed" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentEntry_pkey" PRIMARY KEY ("tournamentId","teamId")
);

-- Natural keys are needed before the backfill (ON CONFLICT targets).
CREATE UNIQUE INDEX "Game_slug_key" ON "Game"("slug");
CREATE UNIQUE INDEX "Season_number_key" ON "Season"("number");

-- AlterTable: add the new columns as nullable first so existing rows survive.
ALTER TABLE "Tournament" ADD COLUMN "seasonId" TEXT,
ADD COLUMN "gameId" TEXT;

ALTER TABLE "PointEvent" ADD COLUMN "seasonId" TEXT,
ADD COLUMN "gameId" TEXT;

-- Backfill: a default discipline and the first season keep existing data intact.
INSERT INTO "Game" (
    "id", "name", "shortName", "slug", "description", "accentColor",
    "isActive", "sortOrder", "createdAt", "updatedAt"
)
VALUES (
    'game_cs2_default',
    'Counter-Strike 2',
    'CS2',
    'cs2',
    'Тактический шутер 5×5 — основная дисциплина лиги.',
    '#f59e0b',
    true,
    0,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "Season" (
    "id", "number", "name", "description", "status", "isCurrent",
    "createdAt", "updatedAt"
)
VALUES (
    'season_1_default',
    1,
    'Сезон 1',
    'Первый сезон лиги.',
    'LIVE',
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("number") DO NOTHING;

UPDATE "Tournament"
SET "seasonId" = COALESCE(
        "seasonId",
        (SELECT "id" FROM "Season" ORDER BY "number" ASC LIMIT 1)
    ),
    "gameId" = COALESCE(
        "gameId",
        (SELECT "id" FROM "Game" ORDER BY "sortOrder" ASC LIMIT 1)
    )
WHERE "seasonId" IS NULL OR "gameId" IS NULL;

UPDATE "PointEvent"
SET "seasonId" = (SELECT "id" FROM "Season" ORDER BY "number" ASC LIMIT 1)
WHERE "seasonId" IS NULL;

UPDATE "PointEvent" AS p
SET "gameId" = t."gameId"
FROM "Match" AS m
JOIN "Tournament" AS t ON t."id" = m."tournamentId"
WHERE p."matchId" = m."id" AND p."gameId" IS NULL;

-- Existing teams join the roster of their tournament.
INSERT INTO "TournamentEntry" ("tournamentId", "teamId", "seed", "createdAt")
SELECT
    t."id",
    tm."id",
    ROW_NUMBER() OVER (
        PARTITION BY t."id"
        ORDER BY tm."seed" NULLS LAST, tm."createdAt" ASC
    )::INTEGER,
    CURRENT_TIMESTAMP
FROM "Tournament" AS t
CROSS JOIN "Team" AS tm
ON CONFLICT DO NOTHING;

-- Enforce the final shape.
ALTER TABLE "Tournament" ALTER COLUMN "seasonId" SET NOT NULL,
ALTER COLUMN "gameId" SET NOT NULL;

ALTER TABLE "PointEvent" ALTER COLUMN "seasonId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Game_sortOrder_idx" ON "Game"("sortOrder");
CREATE INDEX "Season_isCurrent_idx" ON "Season"("isCurrent");
CREATE UNIQUE INDEX "Tournament_seasonId_gameId_key" ON "Tournament"("seasonId", "gameId");
CREATE INDEX "Tournament_gameId_idx" ON "Tournament"("gameId");
CREATE INDEX "PointEvent_seasonId_idx" ON "PointEvent"("seasonId");
CREATE INDEX "PointEvent_gameId_idx" ON "PointEvent"("gameId");
CREATE UNIQUE INDEX "TournamentEntry_tournamentId_seed_key" ON "TournamentEntry"("tournamentId", "seed");

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PointEvent" ADD CONSTRAINT "PointEvent_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PointEvent" ADD CONSTRAINT "PointEvent_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TournamentEntry" ADD CONSTRAINT "TournamentEntry_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TournamentEntry" ADD CONSTRAINT "TournamentEntry_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
