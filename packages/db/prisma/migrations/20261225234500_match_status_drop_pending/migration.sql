-- AlterEnum
BEGIN;
CREATE TYPE "MatchStatus_new" AS ENUM ('ONGOING', 'COMPLETED', 'CANCELLED');
ALTER TABLE "Match" ALTER COLUMN "status" TYPE "MatchStatus_new" USING ("status"::text::"MatchStatus_new");
ALTER TYPE "MatchStatus" RENAME TO "MatchStatus_old";
ALTER TYPE "MatchStatus_new" RENAME TO "MatchStatus";
DROP TYPE "public"."MatchStatus_old";
COMMIT;

