export const RealtimeEvent = {
  FriendsChanged: 'friends:changed',
  PresenceChanged: 'presence:changed',
} as const;

export type PresenceChange = { userId: string; online: boolean };

export const UNAUTHORIZED = 'Unauthorized';

export type SocketData = { userId: string };

export const userRoom = (userId: string) => `user:${userId}`;
