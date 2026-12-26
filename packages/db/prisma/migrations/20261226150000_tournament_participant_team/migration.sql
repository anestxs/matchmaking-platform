-- AlterTable
ALTER TABLE "TournamentParticipant" ADD COLUMN     "locked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "team" INTEGER;
