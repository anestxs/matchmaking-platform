import { api } from '@/lib/api';
import type { FriendUser } from '@/lib/friends';
import type { Mode } from '@/lib/party';

export type TournamentStatus = 'REGISTRATION' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';

export type TournamentRole = 'PLAYER' | 'SPECTATOR';

export type TournamentParticipant = {
  user: FriendUser;
  role: TournamentRole;
  team: number | null;
  locked: boolean;
  mmr: number;
};

export type TournamentInvitation = { id: string; user: FriendUser; createdAt: string };

export type TournamentTeamMember = { user: FriendUser; mmr: number; locked: boolean };

export type TournamentTeam = {
  id: string | null;
  number: number | null;
  name: string;
  seed: number;
  avgMmr: number;
  members: TournamentTeamMember[];
  openSlots: number;
};

export type BracketMatch = {
  id: string | null;
  round: number;
  slot: number;
  teamA: TournamentTeam | null;
  teamB: TournamentTeam | null;
  winner: 'A' | 'B' | null;
  matchId: string | null;
};

export type Tournament = {
  id: string;
  name: string;
  mode: Mode;
  status: TournamentStatus;
  entryCode: string;
  creatorId: string | null;
  maxEntries: number;
  teamSize: number;
  startAt: string | null;
  finishedAt: string | null;
  participants: TournamentParticipant[];
  invitations: TournamentInvitation[];
  teams: TournamentTeam[];
  bracket: BracketMatch[][];
  championTeamId: string | null;
};

export type IncomingTournamentInvitation = {
  id: string;
  tournament: { id: string; name: string; mode: Mode };
  inviter: FriendUser;
  createdAt: string;
};

export type TournamentInviteDeclined = { user: FriendUser; tournamentName: string };

export type TournamentCancelled = { tournamentName: string };

export type CreateTournamentInput = { name: string; mode: Mode; maxEntries: number };

export const TOURNAMENT_SIZES = [2, 4, 8, 16] as const;

export const ENTRY_CODE_PATTERN = /^\d{8}$/;

export function currentTournamentQueryKey(userId: string) {
  return ['tournament', 'current', userId] as const;
}

export function tournamentInvitationsQueryKey(userId: string) {
  return ['tournament', 'invitations', userId] as const;
}

export function roundTitle(round: number, rounds: number) {
  if (round === rounds) return 'Final';
  if (round === rounds - 1) return 'Semifinals';
  if (round === rounds - 2) return 'Quarterfinals';
  return `Round ${round}`;
}

export function bracketBlocker(tournament: Tournament): string | null {
  const filled = tournament.teams.filter((team) => team.members.length > 0);
  const incomplete = filled.filter((team) => team.openSlots > 0);

  if (incomplete.length > 0) {
    return `Fill or empty ${incomplete.map((team) => team.name).join(', ')} first.`;
  }

  if (filled.length < 2) {
    return 'You need at least 2 full teams.';
  }

  return null;
}

export function participantOf(tournament: Tournament, userId: string) {
  return tournament.participants.find((participant) => participant.user.id === userId);
}

export function isStillPlaying(tournament: Tournament, userId: string) {
  const team = tournament.teams.find((entry) =>
    entry.members.some((member) => member.user.id === userId),
  );

  if (!team) return false;

  return !tournament.bracket
    .flat()
    .some(
      (match) =>
        match.winner !== null && (match.winner === 'A' ? match.teamB : match.teamA)?.id === team.id,
    );
}

export function fetchCurrentTournament() {
  return api<Tournament | null>('/tournaments/current');
}

export function fetchTournamentInvitations() {
  return api<IncomingTournamentInvitation[]>('/tournaments/invitations');
}

export function createTournament(input: CreateTournamentInput) {
  return api<Tournament>('/tournaments', { method: 'POST', body: JSON.stringify(input) });
}

export function joinTournament(code: string) {
  return api<Tournament>('/tournaments/join', { method: 'POST', body: JSON.stringify({ code }) });
}

export function inviteToTournament(tournamentId: string, nickname: string, tag: string) {
  return api<Tournament>(`/tournaments/${tournamentId}/invitations`, {
    method: 'POST',
    body: JSON.stringify({ nickname, tag }),
  });
}

export function cancelTournamentInvitation(tournamentId: string, invitationId: string) {
  return api<Tournament>(`/tournaments/${tournamentId}/invitations/${invitationId}`, {
    method: 'DELETE',
  });
}

export function acceptTournamentInvitation(id: string) {
  return api<Tournament>(`/tournaments/invitations/${id}/accept`, { method: 'POST' });
}

export function declineTournamentInvitation(id: string) {
  return api(`/tournaments/invitations/${id}/decline`, { method: 'POST' });
}

export function setTournamentRole(tournamentId: string, userId: string, role: TournamentRole) {
  return api<Tournament>(`/tournaments/${tournamentId}/participants/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function moveToTeam(tournamentId: string, userId: string, team: number) {
  return api<Tournament>(`/tournaments/${tournamentId}/participants/${userId}/team`, {
    method: 'PATCH',
    body: JSON.stringify({ team }),
  });
}

export function swapParticipants(tournamentId: string, userId: string, withUserId: string) {
  return api<Tournament>(`/tournaments/${tournamentId}/participants/${userId}/swap`, {
    method: 'PATCH',
    body: JSON.stringify({ withUserId }),
  });
}

export function setParticipantLocked(tournamentId: string, userId: string, locked: boolean) {
  return api<Tournament>(`/tournaments/${tournamentId}/participants/${userId}/lock`, {
    method: 'PATCH',
    body: JSON.stringify({ locked }),
  });
}

export function startTournament(id: string) {
  return api<Tournament>(`/tournaments/${id}/start`, { method: 'POST' });
}

export function cancelTournament(id: string) {
  return api(`/tournaments/${id}/cancel`, { method: 'POST' });
}

export function leaveTournament(id: string) {
  return api(`/tournaments/${id}/leave`, { method: 'POST' });
}

export function dismissTournament(id: string) {
  return api(`/tournaments/${id}/dismiss`, { method: 'POST' });
}
