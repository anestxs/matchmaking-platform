import type { Mode } from '@matchmaking/db';

export type QueueTicket = {
  id: string;
  mode: Mode;
  partyId?: string;
  userIds: string[];
  mmr: number[];
  enqueuedAt: number;
};

export type ReadyCheck = {
  id: string;
  mode: Mode;
  teams: string[][];
  ticketIds: string[];
  userIds: string[];
  deadline: number;
};

export const READY_CHECK_MS = 30_000;

export const queueKey = (mode: Mode) => `mm:queue:${mode}`;
export const playerKey = (userId: string) => `mm:player:${userId}`;
export const partyKey = (partyId: string) => `mm:party:${partyId}`;
export const ticketKey = (ticketId: string) => `mm:ticket:${ticketId}`;
export const ticketReadyKey = (ticketId: string) =>
  `mm:ticket-ready:${ticketId}`;
export const readyCheckKey = (id: string) => `mm:ready:${id}`;
export const acceptedKey = (id: string) => `mm:ready:${id}:accepted`;
export const READY_CHECKS_KEY = 'mm:ready-checks';
export const MATCHMAKER_LOCK_KEY = 'mm:lock';
