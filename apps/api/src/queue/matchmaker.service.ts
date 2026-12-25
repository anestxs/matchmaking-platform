import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Mode } from '@matchmaking/db';
import { findMatch } from './match-finder';
import { RELEASE_LOCK_SCRIPT } from './queue-scripts';
import { QueueStore } from './queue-store';
import { MATCHMAKER_LOCK_KEY, queueKey } from './queue-ticket';
import { QueueService } from './queue.service';
import { ReadyCheckService } from './ready-check.service';
import { MODE_TEAM_SIZE } from '../parties/party-view';
import { PrismaService } from '../prisma/prisma.service';

const TICK_MS = 2_000;
const LOCK_TTL_MS = 10_000;
const TICKETS_PER_TICK = 50;

@Injectable()
export class MatchmakerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MatchmakerService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly store: QueueStore,
    private readonly queue: QueueService,
    private readonly readyChecks: ReadyCheckService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), TICK_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private async tick() {
    if (this.running) return;
    this.running = true;
    const token = randomUUID();

    try {
      const locked = await this.store.redis.set(
        MATCHMAKER_LOCK_KEY,
        token,
        'PX',
        LOCK_TTL_MS,
        'NX',
      );
      if (locked !== 'OK') return;

      await this.readyChecks.expireDue();
      for (const mode of Object.values(Mode)) {
        await this.matchMode(mode);
      }
    } catch (error) {
      this.logger.error('Matchmaking tick failed', error);
    } finally {
      await this.store.redis
        .eval(RELEASE_LOCK_SCRIPT, 1, MATCHMAKER_LOCK_KEY, token)
        .catch(() => undefined);
      this.running = false;
    }
  }

  private async matchMode(mode: Mode) {
    const teamSize = MODE_TEAM_SIZE[mode];
    const ticketIds = await this.store.redis.zrange(
      queueKey(mode),
      0,
      TICKETS_PER_TICK - 1,
    );
    let tickets = await this.dropUnavailable(
      await this.store.tickets(ticketIds),
    );

    for (;;) {
      const players = tickets.reduce(
        (sum, ticket) => sum + ticket.userIds.length,
        0,
      );
      if (players < teamSize * 2) return;

      const teams = findMatch(tickets, teamSize, Date.now());
      if (!teams) return;

      await this.readyChecks.create(mode, teams);
      const used = new Set(teams.flat().map((ticket) => ticket.id));
      tickets = tickets.filter((ticket) => !used.has(ticket.id));
    }
  }

  private async dropUnavailable<T extends { id: string; userIds: string[] }>(
    tickets: T[],
  ): Promise<T[]> {
    const userIds = tickets.flatMap((ticket) => ticket.userIds);
    if (userIds.length === 0) return tickets;

    const existing = new Set(
      (
        await this.prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true },
        })
      ).map((user) => user.id),
    );

    const available: T[] = [];
    for (const ticket of tickets) {
      if (ticket.userIds.every((id) => existing.has(id))) {
        available.push(ticket);
      } else {
        await this.queue.withdraw(ticket.id, 'player-unavailable');
      }
    }
    return available;
  }
}
