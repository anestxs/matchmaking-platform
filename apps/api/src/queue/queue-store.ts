import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { CANCEL_SCRIPT } from './queue-scripts';
import {
  acceptedKey,
  partyKey,
  playerKey,
  type QueueTicket,
  type ReadyCheck,
  readyCheckKey,
  ticketKey,
  ticketReadyKey,
} from './queue-ticket';
import { REDIS_CLIENT } from '../redis/redis.module';

@Injectable()
export class QueueStore {
  constructor(@Inject(REDIS_CLIENT) readonly redis: Redis) {}

  async ticket(ticketId: string): Promise<QueueTicket | null> {
    const raw = await this.redis.get(ticketKey(ticketId));
    return raw ? (JSON.parse(raw) as QueueTicket) : null;
  }

  async tickets(ticketIds: string[]): Promise<QueueTicket[]> {
    if (ticketIds.length === 0) return [];

    const raws = await this.redis.mget(ticketIds.map(ticketKey));
    return raws.flatMap((raw) => (raw ? [JSON.parse(raw) as QueueTicket] : []));
  }

  ticketIdOfUser(userId: string) {
    return this.redis.get(playerKey(userId));
  }

  ticketIdOfParty(partyId: string) {
    return this.redis.get(partyKey(partyId));
  }

  readyCheckIdOfTicket(ticketId: string) {
    return this.redis.get(ticketReadyKey(ticketId));
  }

  async readyCheck(id: string): Promise<ReadyCheck | null> {
    const raw = await this.redis.get(readyCheckKey(id));
    return raw ? (JSON.parse(raw) as ReadyCheck) : null;
  }

  acceptedUserIds(readyCheckId: string) {
    return this.redis.smembers(acceptedKey(readyCheckId));
  }

  async cancelTicket(ticketId: string): Promise<QueueTicket | null> {
    const raw = await this.redis.eval(CANCEL_SCRIPT, 0, ticketId);
    return typeof raw === 'string' ? (JSON.parse(raw) as QueueTicket) : null;
  }
}
