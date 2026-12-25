import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from '@/lib/api';

export const RealtimeEvent = {
  FriendsChanged: 'friends:changed',
  PresenceChanged: 'presence:changed',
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
