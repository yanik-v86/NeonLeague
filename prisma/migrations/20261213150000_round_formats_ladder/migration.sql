-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN "bestOfByDepth" TEXT NOT NULL DEFAULT '5,5,3,3,3';

-- Drop the old two-value format columns (superseded by per-round formats)
ALTER TABLE "Tournament" DROP COLUMN "bestOfDefault",
DROP COLUMN "bestOfFinal";
