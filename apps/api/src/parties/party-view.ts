import { Mode, Prisma } from '@matchmaking/db';
import { FRIEND_USER_SELECT } from '../friends/friend-view';

export const MODE_TEAM_SIZE: Record<Mode, number> = {
  ONE_V_ONE: 1,
  TWO_V_TWO: 2,
  THREE_V_THREE: 3,
  FOUR_V_FOUR: 4,
  FIVE_V_FIVE: 5,
};

export const PARTY_MODES: Mode[] = [
  Mode.TWO_V_TWO,
  Mode.THREE_V_THREE,
  Mode.FOUR_V_FOUR,
  Mode.FIVE_V_FIVE,
];

export const DEFAULT_PARTY_MODE: Mode = Mode.TWO_V_TWO;

export const JOIN_REQUEST_INCLUDE = {
  requester: { select: FRIEND_USER_SELECT },
} satisfies Prisma.PartyJoinRequestInclude;

export const PARTY_INCLUDE = {
  members: {
    include: { user: { select: FRIEND_USER_SELECT } },
    orderBy: { joinedAt: 'asc' },
  },
  invitations: {
    where: { status: 'PENDING' },
    include: { invitee: { select: FRIEND_USER_SELECT } },
    orderBy: { createdAt: 'asc' },
  },
  joinRequests: {
    include: JOIN_REQUEST_INCLUDE,
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.PartyInclude;

export const INCOMING_INVITATION_INCLUDE = {
  inviter: { select: FRIEND_USER_SELECT },
  party: { select: { mode: true, _count: { select: { members: true } } } },
} satisfies Prisma.PartyInvitationInclude;

type PartyWithDetails = Prisma.PartyGetPayload<{
  include: typeof PARTY_INCLUDE;
}>;

type JoinRequest = Prisma.PartyJoinRequestGetPayload<{
  include: typeof JOIN_REQUEST_INCLUDE;
}>;

type IncomingInvitation = Prisma.PartyInvitationGetPayload<{
  include: typeof INCOMING_INVITATION_INCLUDE;
}>;

export function toPartyView(party: PartyWithDetails) {
  return {
    id: party.id,
    mode: party.mode,
    size: MODE_TEAM_SIZE[party.mode],
    leaderId: party.leaderId,
    members: party.members.map((member) => ({
      user: member.user,
      joinedAt: member.joinedAt,
    })),
    invitations: party.invitations.map((invitation) => ({
      id: invitation.id,
      user: invitation.invitee,
      createdAt: invitation.createdAt,
    })),
    joinRequests: party.joinRequests.map(toJoinRequestView),
  };
}

export function toJoinRequestView(request: JoinRequest) {
  return {
    id: request.id,
    user: request.requester,
    createdAt: request.createdAt,
  };
}

export function toIncomingInvitationView(invitation: IncomingInvitation) {
  return {
    id: invitation.id,
    inviter: invitation.inviter,
    mode: invitation.party.mode,
    memberCount: invitation.party._count.members,
    createdAt: invitation.createdAt,
  };
}
