import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Mode } from '@matchmaking/db';
import {
  ACCEPT_SCRIPT,
  CLAIM_SCRIPT,
  FAIL_SCRIPT,
  FINALIZE_SCRIPT,
  REQUEUE_SCRIPT,
} from './queue-scripts';
import { QueueStore } from './queue-store';
import {
  type QueueTicket,
  READY_CHECK_MS,
  READY_CHECKS_KEY,
  type ReadyCheck,
} from './queue-ticket';
import { MatchesService } from '../matches/matches.service';
import { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';

const READY_CHECK_TTL_MS = READY_CHECK_MS + 60_000;

@Injectable()
export class ReadyCheckService implements OnModuleDestroy {
  private readonly logger = new Logger(ReadyCheckService.name);
  private readonly timers = new Set<NodeJS.Timeout>();

  constructor(
    private readonly store: QueueStore,
    private readonly matches: MatchesService,
    private readonly realtime: RealtimeService,
  ) {}

  async create(mode: Mode, teams: QueueTicket[][]): Promise<boolean> {
    const tickets = teams.flat();
    const check: ReadyCheck = {
      id: randomUUID(),
      mode,
      teams: teams.map((team) => team.map((ticket) => ticket.id)),
      ticketIds: tickets.map((ticket) => ticket.id),
      userIds: tickets.flatMap((ticket) => ticket.userIds),
      deadline: Date.now() + READY_CHECK_MS,
    };

    const claimed = await this.store.redis.eval(
      CLAIM_SCRIPT,
      0,
      JSON.stringify(check),
      String(READY_CHECK_TTL_MS),
    );

    if (claimed !== 1) return false;

    this.expireAt(check.id, check.deadline);

    this.realtime.emitToUsers(check.userIds, RealtimeEvent.MatchFound, {
      readyCheckId: check.id,
      mode,
      deadline: check.deadline,
      total: check.userIds.length,
    });
    this.realtime.emitToUsers(check.userIds, RealtimeEvent.QueueChanged);
    return true;
  }

  async accept(userId: string) {
    const { check } = await this.checkOfUser(userId);

    const accepted = await this.store.redis.eval(
      ACCEPT_SCRIPT,
      0,
      check.id,
      userId,
      String(READY_CHECK_TTL_MS),
    );

    if (typeof accepted !== 'number' || accepted < 0) {
      throw new NotFoundException('This match is no longer available.');
    }

    this.realtime.emitToUsers(check.userIds, RealtimeEvent.MatchReadyProgress, {
      readyCheckId: check.id,
      accepted,
      total: check.userIds.length,
    });

    if (accepted === check.userIds.length) {
      await this.finalize(check.id);
    }

    return { success: true };
  }

  async decline(userId: string) {
    const { check, ticketId } = await this.checkOfUser(userId);
    await this.fail(check.id, ticketId);
    return { success: true };
  }

  async fail(readyCheckId: string, declinedTicketId?: string) {
    const result = await this.store.redis.eval(
      FAIL_SCRIPT,
      0,
      readyCheckId,
      declinedTicketId ?? '',
    );

    if (!Array.isArray(result)) return;

    const [requeued, removed] = (result as unknown[][]).map((list) =>
      (Array.isArray(list) ? list : []).map(
        (raw) => JSON.parse(String(raw)) as QueueTicket,
      ),
    );

    const requeuedUsers = requeued.flatMap((ticket) => ticket.userIds);
    const removedUsers = removed.flatMap((ticket) => ticket.userIds);

    this.realtime.emitToUsers(requeuedUsers, RealtimeEvent.MatchCancelled, {
      readyCheckId,
      requeued: true,
    });
    this.realtime.emitToUsers(removedUsers, RealtimeEvent.MatchCancelled, {
      readyCheckId,
      requeued: false,
    });
    this.realtime.emitToUsers(
      [...requeuedUsers, ...removedUsers],
      RealtimeEvent.QueueChanged,
    );
  }

  onModuleDestroy() {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }

  async expireDue() {
    const due = await this.store.redis.zrangebyscore(
      READY_CHECKS_KEY,
      '-inf',
      Date.now(),
    );

    for (const readyCheckId of due) {
      await this.fail(readyCheckId);
    }
  }

  private expireAt(readyCheckId: string, deadline: number) {
    const timer = setTimeout(
      () => {
        this.timers.delete(timer);
        this.fail(readyCheckId).catch((error: unknown) =>
          this.logger.error(
            `Ready check ${readyCheckId} did not expire`,
            error,
          ),
        );
      },
      Math.max(0, deadline - Date.now()),
    );
    timer.unref();
    this.timers.add(timer);
  }

  private async finalize(readyCheckId: string) {
    const raw = await this.store.redis.eval(FINALIZE_SCRIPT, 0, readyCheckId);

    if (typeof raw !== 'string') return;

    const check = JSON.parse(raw) as ReadyCheck;
    const tickets = new Map(
      (await this.store.tickets(check.ticketIds)).map((ticket) => [
        ticket.id,
        ticket,
      ]),
    );

    let matchId: string;

    try {
      matchId = await this.matches.create(
        check.mode,
        check.teams.map((team) =>
          team.flatMap((ticketId) => {
            const ticket = tickets.get(ticketId);
            return (ticket?.userIds ?? []).map((userId) => ({
              userId,
              partyId: ticket?.partyId,
            }));
          }),
        ),
      );
    } catch (error) {
      this.logger.error(
        'Failed to create a match after the ready check',
        error,
      );
      for (const ticketId of check.ticketIds) {
        await this.store.redis.eval(REQUEUE_SCRIPT, 0, ticketId);
      }
      this.realtime.emitToUsers(check.userIds, RealtimeEvent.MatchCancelled, {
        readyCheckId,
        requeued: true,
      });
      this.realtime.emitToUsers(check.userIds, RealtimeEvent.QueueChanged);
      return;
    }

    for (const ticketId of check.ticketIds) {
      await this.store.cancelTicket(ticketId);
    }

    this.realtime.emitToUsers(check.userIds, RealtimeEvent.MatchStarted, {
      matchId,
    });
    this.realtime.emitToUsers(check.userIds, RealtimeEvent.QueueChanged);
  }

  private async checkOfUser(
    userId: string,
  ): Promise<{ check: ReadyCheck; ticketId: string }> {
    const ticketId = await this.store.ticketIdOfUser(userId);
    const readyCheckId = ticketId
      ? await this.store.readyCheckIdOfTicket(ticketId)
      : null;
    const check = readyCheckId
      ? await this.store.readyCheck(readyCheckId)
      : null;

    if (!ticketId || !check) {
      throw new NotFoundException('There is no match waiting for you.');
    }

    return { check, ticketId };
  }
}
