import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Subscription } from 'rxjs';
import { JoinQueueDto } from './dto/join-queue.dto';
import { ENQUEUE_SCRIPT } from './queue-scripts';
import { QueueStore } from './queue-store';
import type { QueueTicket } from './queue-ticket';
import { ReadyCheckService } from './ready-check.service';
import { PartiesService, type RosterChange } from '../parties/parties.service';
import { PrismaService } from '../prisma/prisma.service';
import { RatingsService } from '../ratings/ratings.service';
import { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';

export type QueueStopReason = 'party-changed' | 'player-unavailable';

export type QueueStatus =
  | { status: 'idle' }
  | {
      status: 'searching';
      mode: QueueTicket['mode'];
      partyId: string | null;
      playerCount: number;
      enqueuedAt: number;
    }
  | {
      status: 'found';
      readyCheckId: string;
      mode: QueueTicket['mode'];
      deadline: number;
      accepted: number;
      total: number;
      youAccepted: boolean;
    };

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private subscription?: Subscription;

  constructor(
    private readonly store: QueueStore,
    private readonly readyChecks: ReadyCheckService,
    private readonly prisma: PrismaService,
    private readonly parties: PartiesService,
    private readonly ratings: RatingsService,
    private readonly realtime: RealtimeService,
  ) {}

  onModuleInit() {
    this.subscription = this.parties.rosterChanged$.subscribe((change) => {
      this.stopForRoster(change).catch((error: unknown) =>
        this.logger.error(
          'Failed to stop a search after a party change',
          error,
        ),
      );
    });
  }

  onModuleDestroy() {
    this.subscription?.unsubscribe();
  }

  async status(userId: string): Promise<QueueStatus> {
    const ticketId = await this.store.ticketIdOfUser(userId);
    const ticket = ticketId ? await this.store.ticket(ticketId) : null;

    if (!ticketId || !ticket) return { status: 'idle' };

    const readyCheckId = await this.store.readyCheckIdOfTicket(ticketId);
    const check = readyCheckId
      ? await this.store.readyCheck(readyCheckId)
      : null;

    if (check) {
      const accepted = await this.store.acceptedUserIds(check.id);
      return {
        status: 'found',
        readyCheckId: check.id,
        mode: check.mode,
        deadline: check.deadline,
        accepted: accepted.length,
        total: check.userIds.length,
        youAccepted: accepted.includes(userId),
      };
    }

    return {
      status: 'searching',
      mode: ticket.mode,
      partyId: ticket.partyId ?? null,
      playerCount: ticket.userIds.length,
      enqueuedAt: ticket.enqueuedAt,
    };
  }

  async join(userId: string, { mode }: JoinQueueDto): Promise<QueueStatus> {
    const membership = await this.prisma.partyMember.findUnique({
      where: { userId },
      select: {
        party: {
          select: {
            id: true,
            mode: true,
            leaderId: true,
            members: { select: { userId: true }, orderBy: { joinedAt: 'asc' } },
          },
        },
      },
    });

    const party = membership?.party;

    if (party && party.leaderId !== userId) {
      throw new ForbiddenException(
        'Only the party leader can start the search.',
      );
    }

    const ticketMode = party?.mode ?? mode;

    if (!ticketMode) {
      throw new BadRequestException('Choose a game mode.');
    }

    const userIds = party
      ? party.members.map((member) => member.userId)
      : [userId];

    await this.assertNotInMatch(userIds);
    await this.assertNotInTournament(userIds);

    const ticket: QueueTicket = {
      id: randomUUID(),
      mode: ticketMode,
      partyId: party?.id,
      userIds,
      mmr: await this.ratings.mmrOf(userIds, ticketMode),
      enqueuedAt: Date.now(),
    };

    const added = await this.store.redis.eval(
      ENQUEUE_SCRIPT,
      0,
      JSON.stringify(ticket),
    );

    if (added !== 1) {
      throw new ConflictException(
        party
          ? 'Your party or one of its players is already searching.'
          : 'You are already searching for a match.',
      );
    }

    this.realtime.emitToUsers(userIds, RealtimeEvent.QueueChanged);
    return this.status(userId);
  }

  async leave(userId: string) {
    const ticketId = await this.store.ticketIdOfUser(userId);

    if (!ticketId || !(await this.withdraw(ticketId))) {
      throw new NotFoundException('You are not searching for a match.');
    }

    return { success: true };
  }

  async withdraw(ticketId: string, reason?: QueueStopReason) {
    const readyCheckId = await this.store.readyCheckIdOfTicket(ticketId);
    const ticket = await this.store.ticket(ticketId);

    if (readyCheckId) {
      await this.readyChecks.fail(readyCheckId, ticketId);
    }

    const cancelled = await this.store.cancelTicket(ticketId);
    const affected = cancelled ?? (readyCheckId ? ticket : null);

    if (!affected) return false;

    this.realtime.emitToUsers(affected.userIds, RealtimeEvent.QueueChanged);
    if (reason) {
      this.realtime.emitToUsers(affected.userIds, RealtimeEvent.QueueStopped, {
        reason,
      });
    }
    return true;
  }

  private async stopForRoster({ partyIds, userIds }: RosterChange) {
    const ticketIds = await Promise.all([
      ...partyIds.map((id) => this.store.ticketIdOfParty(id)),
      ...userIds.map((id) => this.store.ticketIdOfUser(id)),
    ]);

    for (const ticketId of new Set(ticketIds)) {
      if (ticketId) await this.withdraw(ticketId, 'party-changed');
    }
  }

  private async assertNotInTournament(userIds: string[]) {
    const busy = await this.prisma.tournamentParticipant.findFirst({
      where: {
        userId: { in: userIds },
        tournament: { status: { in: ['REGISTRATION', 'ONGOING'] } },
      },
      select: { id: true },
    });

    if (busy) {
      throw new ConflictException(
        'Leave the tournament before searching for a match.',
      );
    }
  }

  private async assertNotInMatch(userIds: string[]) {
    const inMatch = await this.prisma.matchTeamMember.findFirst({
      where: {
        userId: { in: userIds },
        matchTeam: { match: { status: 'ONGOING' } },
      },
      select: { id: true },
    });

    if (inMatch) {
      throw new ConflictException(
        'Finish the current match before searching again.',
      );
    }
  }
}
