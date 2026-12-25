-- DropIndex
DROP INDEX "PartyMember_partyId_userId_key";

-- CreateIndex
CREATE INDEX "PartyInvitation_inviteeId_status_idx" ON "PartyInvitation"("inviteeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PartyMember_userId_key" ON "PartyMember"("userId");

-- CreateIndex
CREATE INDEX "PartyMember_partyId_idx" ON "PartyMember"("partyId");

