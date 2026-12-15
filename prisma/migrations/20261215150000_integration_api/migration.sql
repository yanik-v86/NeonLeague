-- DropIndex
DROP INDEX "PointEvent_matchId_key";

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "apiClientId" TEXT,
ADD COLUMN     "finishedAt" TIMESTAMP(3),
ADD COLUMN     "lastSeenAt" TIMESTAMP(3),
ADD COLUMN     "sideDraw" JSONB,
ADD COLUMN     "startedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "PointEvent" ADD COLUMN     "dedupeKey" TEXT;

-- Backfill stable keys for existing auto awards so they keep matching the
-- recompute logic after matchId stops being unique.
UPDATE "PointEvent"
SET "dedupeKey" = 'match-team:' || "matchId"
WHERE "matchId" IS NOT NULL AND "dedupeKey" IS NULL;

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "captainPlayerId" TEXT;

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "apiEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "championPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "playerAssistPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "playerDeathPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "playerKillPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "playerMvpPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "playerWinPoints" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ApiClient" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiClient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerAccount" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchMap" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "mapNumber" INTEGER NOT NULL,
    "mapName" TEXT,
    "scoreA" INTEGER NOT NULL,
    "scoreB" INTEGER NOT NULL,
    "sideA" TEXT,
    "sideB" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchPlayerStat" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "mapNumber" INTEGER NOT NULL,
    "playerId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "kills" INTEGER NOT NULL DEFAULT 0,
    "deaths" INTEGER NOT NULL DEFAULT 0,
    "assists" INTEGER NOT NULL DEFAULT 0,
    "mvp" INTEGER NOT NULL DEFAULT 0,
    "extra" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchPlayerStat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ApiClient_tokenHash_key" ON "ApiClient"("tokenHash");

-- CreateIndex
CREATE INDEX "ApiClient_gameId_idx" ON "ApiClient"("gameId");

-- CreateIndex
CREATE INDEX "PlayerAccount_playerId_idx" ON "PlayerAccount"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerAccount_gameId_externalId_key" ON "PlayerAccount"("gameId", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerAccount_playerId_gameId_key" ON "PlayerAccount"("playerId", "gameId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchMap_matchId_mapNumber_key" ON "MatchMap"("matchId", "mapNumber");

-- CreateIndex
CREATE INDEX "MatchPlayerStat_matchId_idx" ON "MatchPlayerStat"("matchId");

-- CreateIndex
CREATE INDEX "MatchPlayerStat_playerId_idx" ON "MatchPlayerStat"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchPlayerStat_matchId_mapNumber_playerId_key" ON "MatchPlayerStat"("matchId", "mapNumber", "playerId");

-- CreateIndex
CREATE INDEX "Match_apiClientId_idx" ON "Match"("apiClientId");

-- CreateIndex
CREATE UNIQUE INDEX "PointEvent_dedupeKey_key" ON "PointEvent"("dedupeKey");

-- CreateIndex
CREATE INDEX "PointEvent_matchId_idx" ON "PointEvent"("matchId");

-- CreateIndex
CREATE INDEX "Team_captainPlayerId_idx" ON "Team"("captainPlayerId");

-- AddForeignKey
ALTER TABLE "ApiClient" ADD CONSTRAINT "ApiClient_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_captainPlayerId_fkey" FOREIGN KEY ("captainPlayerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerAccount" ADD CONSTRAINT "PlayerAccount_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerAccount" ADD CONSTRAINT "PlayerAccount_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_apiClientId_fkey" FOREIGN KEY ("apiClientId") REFERENCES "ApiClient"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchMap" ADD CONSTRAINT "MatchMap_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayerStat" ADD CONSTRAINT "MatchPlayerStat_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayerStat" ADD CONSTRAINT "MatchPlayerStat_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayerStat" ADD CONSTRAINT "MatchPlayerStat_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

