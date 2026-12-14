-- CreateTable
CREATE TABLE "SeasonGame" (
    "seasonId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeasonGame_pkey" PRIMARY KEY ("seasonId","gameId")
);

-- CreateIndex
CREATE INDEX "SeasonGame_gameId_idx" ON "SeasonGame"("gameId");

-- Backfill: keep the current behaviour for existing data — every season knows
-- about every game that already exists in the catalog.
INSERT INTO "SeasonGame" ("seasonId", "gameId", "createdAt")
SELECT s."id", g."id", CURRENT_TIMESTAMP
FROM "Season" AS s
CROSS JOIN "Game" AS g
ON CONFLICT DO NOTHING;

-- AddForeignKey
ALTER TABLE "SeasonGame" ADD CONSTRAINT "SeasonGame_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeasonGame" ADD CONSTRAINT "SeasonGame_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
