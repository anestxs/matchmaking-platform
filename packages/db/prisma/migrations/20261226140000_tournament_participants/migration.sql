-- CreateEnum
CREATE TYPE "TournamentRole" AS ENUM ('PLAYER', 'SPECTATOR');

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "finishedAt" TIMESTAMP(3),
ALTER COLUMN "startAt" DROP NOT NULL;

-- AlterTable
ALTER TABLE "TournamentEntry" DROP COLUMN "source",
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "seed" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "TournamentParticipant" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "TournamentRole" NOT NULL,
    "source" "EntrySource",
    "dismissedAt" TIMESTAMP(3),
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TournamentParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TournamentParticipant_userId_idx" ON "TournamentParticipant"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentParticipant_tournamentId_userId_key" ON "TournamentParticipant"("tournamentId", "userId");

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentParticipant" ADD CONSTRAINT "TournamentParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
