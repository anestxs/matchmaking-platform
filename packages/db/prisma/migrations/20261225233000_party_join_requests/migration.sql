-- CreateTable
CREATE TABLE "PartyJoinRequest" (
    "id" TEXT NOT NULL,
    "partyId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartyJoinRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PartyJoinRequest_requesterId_idx" ON "PartyJoinRequest"("requesterId");

-- CreateIndex
CREATE UNIQUE INDEX "PartyJoinRequest_partyId_requesterId_key" ON "PartyJoinRequest"("partyId", "requesterId");

-- AddForeignKey
ALTER TABLE "PartyJoinRequest" ADD CONSTRAINT "PartyJoinRequest_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartyJoinRequest" ADD CONSTRAINT "PartyJoinRequest_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

