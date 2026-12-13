-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "isBye" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "PointEvent" ADD COLUMN     "matchId" TEXT;

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "winPoints" INTEGER NOT NULL DEFAULT 3;

-- CreateIndex
CREATE UNIQUE INDEX "PointEvent_matchId_key" ON "PointEvent"("matchId");

-- AddForeignKey
ALTER TABLE "PointEvent" ADD CONSTRAINT "PointEvent_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE SET NULL ON UPDATE CASCADE;

