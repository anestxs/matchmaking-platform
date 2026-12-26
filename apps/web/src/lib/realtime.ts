import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from '@/lib/api';

export const RealtimeEvent = {
  FriendsChanged: 'friends:changed',
  PresenceChanged: 'presence:changed',
  PartyChanged: 'party:changed',
  PartyInvited: 'party:invited',
  PartyJoinRequested: 'party:join-requested',
  PartyJoinDeclined: 'party:join-declined',
  PartyInviteDeclined: 'party:invite-declined',
  QueueChanged: 'queue:changed',
  QueueStopped: 'queue:stopped',
  MatchFound: 'match:found',
  MatchReadyProgress: 'match:ready-progress',
  MatchCancelled: 'match:cancelled',
  MatchStarted: 'match:started',
  MatchFinished: 'match:finished',
  ChatMessage: 'chat:message',
  ChatChanged: 'chat:changed',
  ChatMessageUpdated: 'chat:message-updated',
  ChatRead: 'chat:read',
  TournamentChanged: 'tournament:changed',
  TournamentInvited: 'tournament:invited',
  TournamentInviteDeclined: 'tournament:invite-declined',
  TournamentCancelled: 'tournament:cancelled',
} as const;

export type PresenceChange = { userId: string; online: boolean };

export const UNAUTHORIZED = 'Unauthorized';

let socket: Socket | null = null;

export function getSocket(): Socket {
  socket ??= io(process.env.NEXT_PUBLIC_API_URL, {
    autoConnect: false,
    transports: ['websocket'],
    auth: (callback) => callback({ token: getAccessToken() }),
  });

  return socket;
}
