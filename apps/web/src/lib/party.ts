import { api } from '@/lib/api';
import type { FriendUser } from '@/lib/friends';

export type Mode = 'ONE_V_ONE' | 'TWO_V_TWO' | 'THREE_V_THREE' | 'FOUR_V_FOUR' | 'FIVE_V_FIVE';

export const MODES: { value: Mode; label: string; size: number }[] = [
  { value: 'ONE_V_ONE', label: '1v1', size: 1 },
  { value: 'TWO_V_TWO', label: '2v2', size: 2 },
  { value: 'THREE_V_THREE', label: '3v3', size: 3 },
  { value: 'FOUR_V_FOUR', label: '4v4', size: 4 },
  { value: 'FIVE_V_FIVE', label: '5v5', size: 5 },
];

export const PARTY_MODES = MODES.filter((mode) => mode.value !== 'ONE_V_ONE');

export const MAX_PARTY_SIZE = Math.max(...MODES.map((mode) => mode.size));

export type PartyMember = { user: FriendUser; joinedAt: string };

export type OutgoingPartyInvitation = { id: string; user: FriendUser; createdAt: string };

export type PartyJoinRequest = { id: string; user: FriendUser; createdAt: string };

export type Party = {
  id: string;
  mode: Mode;
  size: number;
  leaderId: string;
  members: PartyMember[];
  invitations: OutgoingPartyInvitation[];
  joinRequests: PartyJoinRequest[];
};

export type IncomingPartyInvitation = {
  id: string;
  inviter: FriendUser;
  mode: Mode;
  memberCount: number;
  createdAt: string;
};

export type PartyJoinDeclined = { leader: FriendUser };

export type PartyInviteDeclined = { invitee: FriendUser };

export type FriendParty = {
  friendId: string;
  partyId: string;
  mode: Mode;
  size: number;
  memberCount: number;
  requestId: string | null;
};

export type FriendActivity = {
  friendId: string;
  activity: 'tournament' | 'match';
};

export type PartyState = {
  party: Party | null;
  invitations: IncomingPartyInvitation[];
  friendParties: FriendParty[];
  friendActivities: FriendActivity[];
};

export function partyQueryKey(userId: string) {
  return ['party', userId] as const;
}

export function modeLabel(mode: Mode) {
  return MODES.find((option) => option.value === mode)?.label ?? mode;
}

export function invitationDetail(invitation: IncomingPartyInvitation) {
  const players = invitation.memberCount === 1 ? 'player' : 'players';
  return `${modeLabel(invitation.mode)} party, ${invitation.memberCount} ${players}`;
}

export function friendActivity(state: PartyState | undefined, friendId: string) {
  return state?.friendActivities.find((entry) => entry.friendId === friendId)?.activity ?? null;
}

export function friendPartyDetail(state: PartyState | undefined, friendId: string) {
  const activity = friendActivity(state, friendId);
  if (activity === 'match') return 'In a match';
  if (activity === 'tournament') return 'In a tournament';

  const friendParty = state?.friendParties.find((entry) => entry.friendId === friendId);

  if (!friendParty) return undefined;
  if (friendParty.partyId === state?.party?.id) return 'In your party';

  const status = `In a ${modeLabel(friendParty.mode)} party (${friendParty.memberCount}/${friendParty.size})`;
  return friendParty.requestId ? `${status}, request sent` : status;
}

export function fetchParty() {
  return api<PartyState>('/party');
}

export function createParty() {
  return api('/party', { method: 'POST' });
}

export function inviteToParty(userId: string) {
  return api('/party/invitations', { method: 'POST', body: JSON.stringify({ userId }) });
}

export function acceptPartyInvitation(id: string) {
  return api(`/party/invitations/${id}/accept`, { method: 'POST' });
}

export function declinePartyInvitation(id: string) {
  return api(`/party/invitations/${id}/decline`, { method: 'POST' });
}

export function cancelPartyInvitation(id: string) {
  return api(`/party/invitations/${id}`, { method: 'DELETE' });
}

export function requestToJoinParty(partyId: string) {
  return api('/party/join-requests', { method: 'POST', body: JSON.stringify({ partyId }) });
}

export function cancelJoinRequest(id: string) {
  return api(`/party/join-requests/${id}`, { method: 'DELETE' });
}

export function acceptJoinRequest(id: string) {
  return api(`/party/join-requests/${id}/accept`, { method: 'POST' });
}

export function declineJoinRequest(id: string) {
  return api(`/party/join-requests/${id}/decline`, { method: 'POST' });
}

export function setPartyMode(mode: Mode) {
  return api('/party', { method: 'PATCH', body: JSON.stringify({ mode }) });
}

export function leaveParty() {
  return api('/party/leave', { method: 'POST' });
}

export function transferPartyLeadership(userId: string) {
  return api(`/party/members/${userId}/leader`, { method: 'POST' });
}

export function kickFromParty(userId: string) {
  return api(`/party/members/${userId}`, { method: 'DELETE' });
}
