import { api } from '@/lib/api';
import type { FriendUser } from '@/lib/friends';
import type { Mode } from '@/lib/party';

export type QueueStatus =
  | { status: 'idle' }
  | {
      status: 'searching';
      mode: Mode;
      partyId: string | null;
      playerCount: number;
      enqueuedAt: number;
    }
  | {
      status: 'found';
      readyCheckId: string;
      mode: Mode;
      deadline: number;
      accepted: number;
      total: number;
      youAccepted: boolean;
    };

export type MatchPlayer = {
  user: FriendUser | null;
  mmrBefore: number;
  mmrAfter: number | null;
};

export type MatchTeam = {
  id: string;
  captainId: string | null;
  avgMmr: number;
  members: MatchPlayer[];
};

export type Match = {
  id: string;
  mode: Mode;
  status: 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  winnerTeamId: string | null;
  createdAt: string;
  teams: MatchTeam[];
};

export type QueueStopped = { reason: 'party-changed' | 'player-unavailable' };

export type MatchCancelled = { readyCheckId: string; requeued: boolean };

export type MatchFinished = { matchId: string; winnerTeamId: string | null };

export const READY_CHECK_SECONDS = 30;

export function queueQueryKey(userId: string) {
  return ['queue', userId] as const;
}

export function currentMatchQueryKey(userId: string) {
  return ['match', 'current', userId] as const;
}

export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, '0')}`;
}

export function teamOf(match: Match, userId: string) {
  return match.teams.find((team) => team.members.some((member) => member.user?.id === userId));
}

export function fetchQueueStatus() {
  return api<QueueStatus>('/queue');
}

export function joinQueue(mode?: Mode) {
  return api<QueueStatus>('/queue', { method: 'POST', body: JSON.stringify({ mode }) });
}

export function leaveQueue() {
  return api('/queue', { method: 'DELETE' });
}

export function acceptMatch() {
  return api('/queue/accept', { method: 'POST' });
}

export function declineMatch() {
  return api('/queue/decline', { method: 'POST' });
}

export function fetchCurrentMatch() {
  return api<Match | null>('/matches/current');
}

export function fetchMatch(id: string) {
  return api<Match>(`/matches/${id}`);
}

export function finishMatch(id: string) {
  return api<Match>(`/matches/${id}/finish`, { method: 'POST' });
}
