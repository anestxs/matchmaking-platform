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
import { randomInt } from 'node:crypto';
import type { Subscription } from 'rxjs';
import { type Mode, Prisma, type TournamentRole } from '@matchmaking/db';
import { averageMmr, firstRound, pickTeam, roundCount } from './bracket';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { InviteToTournamentDto } from './dto/invite-to-tournament.dto';
import {
  ACTIVE_TOURNAMENT_STATUSES,
  INCOMING_TOURNAMENT_INVITATION_INCLUDE,
  TOURNAMENT_INCLUDE,
  type TournamentWithDetails,
  toIncomingTournamentInvitationView,
  toTournamentView,
} from './tournament-view';
import { FRIEND_USER_SELECT } from '../friends/friend-view';
import { type FinishedMatch, MatchesService } from '../matches/matches.service';
import { MODE_TEAM_SIZE } from '../parties/party-view';
import { isUniqueViolation } from '../prisma/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { QueueStore } from '../queue/queue-store';
import { RatingsService } from '../ratings/ratings.service';
import { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';

type Db = Prisma.TransactionClient;

type MatchSlot = {
  id: string;
  entryAId: string | null;
  entryBId: string | null;
};

const CODE_ATTEMPTS = 5;

@Injectable()
export class TournamentsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TournamentsService.name);
  private subscription?: Subscription;

  constructor(
    private readonly prisma: PrismaService,
    private readonly matches: MatchesService,
    private readonly ratings: RatingsService,
    private readonly queue: QueueStore,
    private readonly realtime: RealtimeService,
  ) {}

  onModuleInit() {
    this.subscription = this.matches.finished$.subscribe((finished) => {
      this.advance(finished).catch((error: unknown) =>
        this.logger.error('Failed to advance a tournament bracket', error),
      );
    });
  }

  onModuleDestroy() {
    this.subscription?.unsubscribe();
  }

  async current(userId: string) {
    const participant = await this.prisma.tournamentParticipant.findFirst({
      where: {
        userId,
        OR: [
          { tournament: { status: { in: [...ACTIVE_TOURNAMENT_STATUSES] } } },
          { tournament: { status: 'COMPLETED' }, dismissedAt: null },
        ],
      },
      orderBy: { joinedAt: 'desc' },
      select: { tournamentId: true },
    });

    return participant ? this.view(participant.tournamentId) : null;
  }

  async invitations(userId: string) {
    const invitations = await this.prisma.tournamentInvitation.findMany({
      where: {
        inviteeId: userId,
        status: 'PENDING',
        tournament: { status: 'REGISTRATION' },
      },
      include: INCOMING_TOURNAMENT_INVITATION_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return invitations.map(toIncomingTournamentInvitationView);
  }

  async create(
    userId: string,
    { name, mode, maxEntries }: CreateTournamentDto,
  ) {
    await this.assertFree(userId);

    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      try {
        const tournament = await this.prisma.tournament.create({
          data: {
            name,
            mode,
            maxEntries,
            format: 'SINGLE_ELIMINATION',
            entryCode: randomInt(0, 100_000_000).toString().padStart(8, '0'),
            creatorId: userId,
            participants: { create: { userId, role: 'SPECTATOR' } },
          },
          select: { id: true },
        });

        return this.view(tournament.id);
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
      }
    }

    throw new ConflictException('Could not create the tournament. Try again.');
  }

  async join(userId: string, code: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { entryCode: code },
      select: { id: true, status: true },
    });

    if (!tournament || tournament.status !== 'REGISTRATION') {
      throw new NotFoundException('No open tournament uses this code.');
    }

    const existing = await this.prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId: tournament.id, userId } },
      select: { id: true },
    });

    if (existing) return this.view(tournament.id);

    await this.assertFree(userId);

    await this.prisma.$transaction(async (tx) => {
      await this.lockTournament(tx, tournament.id);
      await tx.tournamentInvitation.deleteMany({
        where: { tournamentId: tournament.id, inviteeId: userId },
      });
      await this.assertCapacity(tx, tournament.id, 1);
      await tx.tournamentParticipant.create({
        data: {
          tournamentId: tournament.id,
          userId,
          role: 'PLAYER',
          team: await this.freeTeam(tx, tournament.id),
          source: 'CODE',
        },
      });
    });

    await this.notify(tournament.id);
    return this.view(tournament.id);
  }

  async invite(
    userId: string,
    tournamentId: string,
    { nickname, tag }: InviteToTournamentDto,
  ) {
    await this.asCreator(userId, tournamentId);

    const invitee = await this.prisma.user.findUnique({
      where: { nickname_tag: { nickname, tag } },
      select: { id: true },
    });

    if (!invitee) {
      throw new NotFoundException(`No player is called ${nickname}#${tag}.`);
    }

    if (invitee.id === userId) {
      throw new BadRequestException('Switch yourself to a player instead.');
    }

    const invitation = await this.prisma.$transaction(async (tx) => {
      const participant = await tx.tournamentParticipant.findUnique({
        where: { tournamentId_userId: { tournamentId, userId: invitee.id } },
        select: { id: true },
      });

      if (participant) {
        throw new ConflictException(
          'This player is already in the tournament.',
        );
      }

      const existing = await tx.tournamentInvitation.findUnique({
        where: {
          tournamentId_inviteeId: { tournamentId, inviteeId: invitee.id },
        },
        select: { status: true },
      });

      if (existing?.status === 'PENDING') {
        throw new ConflictException('This player is already invited.');
      }

      await this.assertCapacity(tx, tournamentId, 1);

      return tx.tournamentInvitation.upsert({
        where: {
          tournamentId_inviteeId: { tournamentId, inviteeId: invitee.id },
        },
        create: { tournamentId, inviterId: userId, inviteeId: invitee.id },
        update: { status: 'PENDING', inviterId: userId },
        include: INCOMING_TOURNAMENT_INVITATION_INCLUDE,
      });
    });

    this.realtime.emitToUsers(
      [invitee.id],
      RealtimeEvent.TournamentInvited,
      toIncomingTournamentInvitationView(invitation),
    );
    await this.notify(tournamentId);
    return this.view(tournamentId);
  }

  async cancelInvitation(
    userId: string,
    tournamentId: string,
    invitationId: string,
  ) {
    await this.asCreator(userId, tournamentId);

    const invitation = await this.prisma.tournamentInvitation.findFirst({
      where: { id: invitationId, tournamentId, status: 'PENDING' },
      select: { inviteeId: true },
    });

    if (!invitation) {
      throw new NotFoundException('This invitation is no longer pending.');
    }

    await this.prisma.tournamentInvitation.delete({
      where: { id: invitationId },
    });

    await this.notify(tournamentId, [invitation.inviteeId]);
    return this.view(tournamentId);
  }

  async accept(userId: string, invitationId: string) {
    const invitation = await this.pendingInvitation(userId, invitationId);
    await this.assertFree(userId);

    await this.prisma.$transaction(async (tx) => {
      await this.lockTournament(tx, invitation.tournamentId);
      await this.assertCapacity(tx, invitation.tournamentId, 0);
      await tx.tournamentInvitation.update({
        where: { id: invitationId },
        data: { status: 'ACCEPTED' },
      });
      await tx.tournamentParticipant.create({
        data: {
          tournamentId: invitation.tournamentId,
          userId,
          role: 'PLAYER',
          team: await this.freeTeam(tx, invitation.tournamentId),
          source: 'INVITATION',
        },
      });
    });

    await this.notify(invitation.tournamentId);
    return this.view(invitation.tournamentId);
  }

  async decline(userId: string, invitationId: string) {
    const invitation = await this.pendingInvitation(userId, invitationId);

    const declined = await this.prisma.tournamentInvitation.update({
      where: { id: invitationId },
      data: { status: 'DECLINED' },
      select: {
        inviterId: true,
        invitee: { select: FRIEND_USER_SELECT },
        tournament: { select: { name: true } },
      },
    });

    this.realtime.emitToUsers(
      [declined.inviterId],
      RealtimeEvent.TournamentInviteDeclined,
      { user: declined.invitee, tournamentName: declined.tournament.name },
    );
    await this.notify(invitation.tournamentId, [userId]);
    return { success: true };
  }

  async setRole(
    userId: string,
    tournamentId: string,
    targetId: string,
    role: TournamentRole,
  ) {
    await this.asCreator(userId, tournamentId);

    await this.prisma.$transaction(async (tx) => {
      await this.lockTournament(tx, tournamentId);
      const participant = await this.participantOf(tx, tournamentId, targetId);

      if (participant.role === role) return;

      if (role === 'PLAYER') await this.assertCapacity(tx, tournamentId, 1);

      await tx.tournamentParticipant.update({
        where: { tournamentId_userId: { tournamentId, userId: targetId } },
        data: {
          role,
          locked: false,
          team:
            role === 'PLAYER' ? await this.freeTeam(tx, tournamentId) : null,
        },
      });
    });

    await this.notify(tournamentId);
    return this.view(tournamentId);
  }

  async moveToTeam(
    userId: string,
    tournamentId: string,
    targetId: string,
    team: number,
  ) {
    const tournament = await this.inRegistration(userId, tournamentId);
    const isCreator = tournament.creatorId === userId;

    if (!isCreator && targetId !== userId) {
      throw new ForbiddenException(
        'Only the tournament creator can move other players.',
      );
    }

    if (team > tournament.maxEntries) {
      throw new BadRequestException('This team does not exist.');
    }

    await this.prisma.$transaction(async (tx) => {
      await this.lockTournament(tx, tournamentId);
      const participant = await this.participantOf(tx, tournamentId, targetId);

      if (participant.role !== 'PLAYER') {
        throw new ConflictException('Spectators are not on a team.');
      }

      if (participant.team === team) return;

      if (participant.locked && !isCreator) {
        throw new ForbiddenException(
          'The tournament creator locked you on your team.',
        );
      }

      const size = await tx.tournamentParticipant.count({
        where: { tournamentId, role: 'PLAYER', team },
      });

      if (size >= MODE_TEAM_SIZE[tournament.mode]) {
        throw new ConflictException('This team is full.');
      }

      await tx.tournamentParticipant.update({
        where: { tournamentId_userId: { tournamentId, userId: targetId } },
        data: { team },
      });
    });

    await this.notify(tournamentId);
    return this.view(tournamentId);
  }

  async swap(
    userId: string,
    tournamentId: string,
    firstId: string,
    secondId: string,
  ) {
    await this.asCreator(userId, tournamentId);

    await this.prisma.$transaction(async (tx) => {
      await this.lockTournament(tx, tournamentId);
      const first = await this.participantOf(tx, tournamentId, firstId);
      const second = await this.participantOf(tx, tournamentId, secondId);

      if (first.role !== 'PLAYER' || second.role !== 'PLAYER') {
        throw new ConflictException('Spectators are not on a team.');
      }

      if (first.team === second.team) {
        throw new ConflictException('These players are already on one team.');
      }

      await tx.tournamentParticipant.update({
        where: { tournamentId_userId: { tournamentId, userId: firstId } },
        data: { team: second.team },
      });
      await tx.tournamentParticipant.update({
        where: { tournamentId_userId: { tournamentId, userId: secondId } },
        data: { team: first.team },
      });
    });

    await this.notify(tournamentId);
    return this.view(tournamentId);
  }

  async setLocked(
    userId: string,
    tournamentId: string,
    targetId: string,
    locked: boolean,
  ) {
    await this.asCreator(userId, tournamentId);

    const { count } = await this.prisma.tournamentParticipant.updateMany({
      where: { tournamentId, userId: targetId, role: 'PLAYER' },
      data: { locked },
    });

    if (count === 0) {
      throw new NotFoundException('This player is not on a team.');
    }

    await this.notify(tournamentId);
    return this.view(tournamentId);
  }

  async leave(userId: string, tournamentId: string) {
    const tournament = await this.prisma.tournament.findFirst({
      where: { id: tournamentId, participants: { some: { userId } } },
      select: { creatorId: true, status: true },
    });

    if (!tournament) {
      throw new NotFoundException('You are not in this tournament.');
    }

    if (
      tournament.creatorId === userId &&
      tournament.status === 'REGISTRATION'
    ) {
      throw new ConflictException(
        'Cancel the tournament instead of leaving it.',
      );
    }

    if (
      tournament.status === 'ONGOING' &&
      (await this.stillPlaying(userId, tournamentId))
    ) {
      throw new ConflictException('You can leave once your team is out.');
    }

    await this.prisma.tournamentParticipant.delete({
      where: { tournamentId_userId: { tournamentId, userId } },
    });

    await this.notify(tournamentId, [userId]);
    return { success: true };
  }

  async dismiss(userId: string, tournamentId: string) {
    const { count } = await this.prisma.tournamentParticipant.updateMany({
      where: { tournamentId, userId, tournament: { status: 'COMPLETED' } },
      data: { dismissedAt: new Date() },
    });

    if (count === 0) {
      throw new NotFoundException('This tournament is not finished yet.');
    }

    return { success: true };
  }

  async cancel(userId: string, tournamentId: string) {
    await this.asCreator(userId, tournamentId);

    const audience = await this.audience(tournamentId);
    const cancelled = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.tournament.updateMany({
        where: { id: tournamentId, status: 'REGISTRATION' },
        data: { status: 'CANCELLED' },
      });

      if (count === 0) return null;

      await tx.tournamentInvitation.deleteMany({
        where: { tournamentId, status: 'PENDING' },
      });

      return tx.tournament.findUniqueOrThrow({
        where: { id: tournamentId },
        select: { name: true },
      });
    });

    if (!cancelled) {
      throw new ConflictException(
        'Only a tournament in registration can be cancelled.',
      );
    }

    this.realtime.emitToUsers(
      audience.filter((id) => id !== userId),
      RealtimeEvent.TournamentCancelled,
      { tournamentName: cancelled.name },
    );
    this.realtime.emitToUsers(audience, RealtimeEvent.TournamentChanged, {
      tournamentId,
    });
    this.realtime.publishActivity(audience);
    return { success: true };
  }

  async start(userId: string, tournamentId: string) {
    const tournament = await this.asCreator(userId, tournamentId);
    const teamSize = MODE_TEAM_SIZE[tournament.mode];

    const rosters = new Map<number, string[]>();
    for (const participant of tournament.participants) {
      if (participant.role !== 'PLAYER' || participant.team === null) continue;
      rosters.set(participant.team, [
        ...(rosters.get(participant.team) ?? []),
        participant.userId,
      ]);
    }

    const incomplete = [...rosters]
      .filter(([, members]) => members.length < teamSize)
      .map(([team]) => team)
      .sort((a, b) => a - b);

    if (incomplete.length > 0) {
      throw new BadRequestException(
        `Fill or empty ${incomplete.map((team) => `Team ${team}`).join(', ')} first.`,
      );
    }

    if (rosters.size < 2) {
      throw new BadRequestException('You need at least 2 full teams.');
    }

    const ratings = await this.ratings.ratingsOf(
      [...rosters.values()].flat(),
      tournament.mode,
    );
    const teams = [...rosters]
      .map(([number, members]) => ({
        number,
        members,
        avgMmr: averageMmr(
          members.map((id) => ({ mmr: ratings.get(id)?.mmr ?? 0 })),
        ),
      }))
      .sort((a, b) => b.avgMmr - a.avgMmr || a.number - b.number);

    const launch = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.tournament.updateMany({
        where: { id: tournamentId, status: 'REGISTRATION' },
        data: { status: 'ONGOING', startAt: new Date() },
      });

      if (count === 0) {
        throw new ConflictException('This tournament has already started.');
      }

      await tx.tournamentInvitation.deleteMany({
        where: { tournamentId, status: 'PENDING' },
      });

      const entryIds: string[] = [];
      for (const [index, team] of teams.entries()) {
        const entry = await tx.tournamentEntry.create({
          data: {
            tournamentId,
            name: `Team ${team.number}`,
            seed: index + 1,
            members: {
              create: team.members.map((memberId) => ({ userId: memberId })),
            },
          },
          select: { id: true },
        });
        entryIds.push(entry.id);
      }

      return this.buildBracket(tx, tournamentId, entryIds);
    });

    await this.launchMatches(tournament.mode, launch);
    await this.notify(tournamentId);
    return this.view(tournamentId);
  }

  async handleUserDeleted(tx: Db, userId: string) {
    const created = await tx.tournament.findMany({
      where: { creatorId: userId, status: 'REGISTRATION' },
      select: { id: true },
    });
    const ids = created.map((tournament) => tournament.id);

    await tx.tournament.updateMany({
      where: { id: { in: ids } },
      data: { status: 'CANCELLED' },
    });
    await tx.tournamentInvitation.deleteMany({
      where: { tournamentId: { in: ids }, status: 'PENDING' },
    });
  }

  private async assertNotInTournament(userIds: string[], message: string) {
    const busy = await this.prisma.tournamentParticipant.findFirst({
      where: {
        userId: { in: userIds },
        tournament: { status: { in: [...ACTIVE_TOURNAMENT_STATUSES] } },
      },
      select: { id: true },
    });

    if (busy) throw new ConflictException(message);
  }

  private async buildBracket(tx: Db, tournamentId: string, entryIds: string[]) {
    const rounds = roundCount(entryIds.length);
    const ids = new Map<string, string>();
    const key = (round: number, slot: number) => `${round}:${slot}`;

    for (let round = rounds; round >= 1; round -= 1) {
      const slots = 2 ** (rounds - round);
      for (let slot = 0; slot < slots; slot += 1) {
        const node = await tx.tournamentMatch.create({
          data: {
            tournamentId,
            round,
            slot,
            nextMatchId:
              round < rounds
                ? ids.get(key(round + 1, Math.floor(slot / 2)))
                : null,
          },
          select: { id: true },
        });
        ids.set(key(round, slot), node.id);
      }
    }

    const ready: string[] = [];

    for (const [slot, [entryA, entryB]] of firstRound(entryIds).entries()) {
      const id = ids.get(key(1, slot));
      if (!id) continue;

      await tx.tournamentMatch.update({
        where: { id },
        data: { entryAId: entryA, entryBId: entryB },
      });

      if (entryA && entryB) {
        ready.push(id);
        continue;
      }

      const winner = entryA ?? entryB;
      if (!winner) continue;

      await tx.tournamentMatch.update({
        where: { id },
        data: { winnerEntryId: winner },
      });
      const next = await this.placeWinner(tx, id, winner);
      if (next) ready.push(next);
    }

    return ready;
  }

  private async placeWinner(tx: Db, matchId: string, winnerEntryId: string) {
    const node = await tx.tournamentMatch.findUniqueOrThrow({
      where: { id: matchId },
      select: { slot: true, nextMatchId: true },
    });

    if (!node.nextMatchId) return null;

    await tx.$queryRaw`SELECT id FROM "TournamentMatch" WHERE id = ${node.nextMatchId} FOR UPDATE`;

    const next: MatchSlot = await tx.tournamentMatch.update({
      where: { id: node.nextMatchId },
      data:
        node.slot % 2 === 0
          ? { entryAId: winnerEntryId }
          : { entryBId: winnerEntryId },
      select: { id: true, entryAId: true, entryBId: true },
    });

    return next.entryAId && next.entryBId ? next.id : null;
  }

  private async launchMatches(mode: Mode, tournamentMatchIds: string[]) {
    for (const id of tournamentMatchIds) {
      const node = await this.prisma.tournamentMatch.findUniqueOrThrow({
        where: { id },
        select: {
          matchId: true,
          tournamentId: true,
          entryA: { select: { members: { select: { userId: true } } } },
          entryB: { select: { members: { select: { userId: true } } } },
        },
      });

      if (node.matchId || !node.entryA || !node.entryB) continue;

      const teams = [node.entryA, node.entryB].map((entry) =>
        entry.members.map((member) => ({ userId: member.userId })),
      );
      const matchId = await this.matches.create(mode, teams);

      await this.prisma.tournamentMatch.update({
        where: { id },
        data: { matchId },
      });

      this.realtime.emitToUsers(
        teams.flat().map((player) => player.userId),
        RealtimeEvent.MatchStarted,
        { matchId, tournamentId: node.tournamentId },
      );
    }
  }

  private async advance({ matchId, winnerUserIds }: FinishedMatch) {
    const node = await this.prisma.tournamentMatch.findUnique({
      where: { matchId },
      select: {
        id: true,
        tournamentId: true,
        winnerEntryId: true,
        entryAId: true,
        entryBId: true,
        entryA: { select: { members: { select: { userId: true } } } },
        tournament: { select: { mode: true } },
      },
    });

    if (!node || node.winnerEntryId || !node.entryAId || !node.entryBId) return;

    const aWon = node.entryA?.members.some((member) =>
      winnerUserIds.includes(member.userId),
    );
    const winner = aWon ? node.entryAId : node.entryBId;

    const ready = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.tournamentMatch.updateMany({
        where: { id: node.id, winnerEntryId: null },
        data: { winnerEntryId: winner },
      });

      if (count === 0) return null;

      const next = await this.placeWinner(tx, node.id, winner);
      const isFinal = !(
        await tx.tournamentMatch.findUniqueOrThrow({
          where: { id: node.id },
          select: { nextMatchId: true },
        })
      ).nextMatchId;

      if (isFinal) {
        await tx.tournament.update({
          where: { id: node.tournamentId },
          data: { status: 'COMPLETED', finishedAt: new Date() },
        });
      }

      return next ? [next] : [];
    });

    if (ready === null) return;

    await this.launchMatches(node.tournament.mode, ready);
    await this.notify(node.tournamentId);
  }

  private async stillPlaying(userId: string, tournamentId: string) {
    const entry = await this.prisma.tournamentEntry.findFirst({
      where: { tournamentId, members: { some: { userId } } },
      select: { id: true },
    });

    if (!entry) return false;

    const lost = await this.prisma.tournamentMatch.findFirst({
      where: {
        tournamentId,
        winnerEntryId: { not: null },
        OR: [{ entryAId: entry.id }, { entryBId: entry.id }],
        NOT: { winnerEntryId: entry.id },
      },
      select: { id: true },
    });

    return !lost;
  }

  private async lockTournament(tx: Db, tournamentId: string) {
    await tx.$queryRaw`SELECT id FROM "Tournament" WHERE id = ${tournamentId} FOR UPDATE`;
  }

  private async freeTeam(tx: Db, tournamentId: string) {
    const tournament = await tx.tournament.findUniqueOrThrow({
      where: { id: tournamentId },
      select: {
        mode: true,
        maxEntries: true,
        participants: {
          where: { role: 'PLAYER', team: { not: null } },
          select: { team: true },
        },
      },
    });

    const sizes = new Map<number, number>();
    for (const { team } of tournament.participants) {
      if (team !== null) sizes.set(team, (sizes.get(team) ?? 0) + 1);
    }

    const team = pickTeam(
      sizes,
      MODE_TEAM_SIZE[tournament.mode],
      tournament.maxEntries,
    );

    if (team === null) {
      throw new ConflictException('Every team in this tournament is full.');
    }

    return team;
  }

  private async participantOf(tx: Db, tournamentId: string, userId: string) {
    const participant = await tx.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
      select: { role: true, team: true, locked: true },
    });

    if (!participant) {
      throw new NotFoundException('This player is not in the tournament.');
    }

    return participant;
  }

  private async inRegistration(userId: string, tournamentId: string) {
    const tournament = await this.prisma.tournament.findFirst({
      where: { id: tournamentId, participants: { some: { userId } } },
      select: { creatorId: true, status: true, mode: true, maxEntries: true },
    });

    if (!tournament) {
      throw new NotFoundException('This tournament does not exist.');
    }

    if (tournament.status !== 'REGISTRATION') {
      throw new ConflictException(
        'The teams are final once the bracket is created.',
      );
    }

    return tournament;
  }

  private async assertFree(userId: string) {
    await this.assertNotInTournament(
      [userId],
      'You are already in a tournament.',
    );

    if (await this.queue.ticketIdOfUser(userId)) {
      throw new ConflictException('Stop searching for a match first.');
    }

    const inMatch = await this.prisma.matchTeamMember.findFirst({
      where: { userId, matchTeam: { match: { status: 'ONGOING' } } },
      select: { id: true },
    });

    if (inMatch) {
      throw new ConflictException('Finish the current match first.');
    }
  }

  private async assertCapacity(tx: Db, tournamentId: string, adding: number) {
    const tournament = await tx.tournament.findUniqueOrThrow({
      where: { id: tournamentId },
      select: {
        mode: true,
        maxEntries: true,
        _count: {
          select: {
            participants: { where: { role: 'PLAYER' } },
            invitations: { where: { status: 'PENDING' } },
          },
        },
      },
    });

    const capacity = tournament.maxEntries * MODE_TEAM_SIZE[tournament.mode];
    const taken =
      tournament._count.participants + tournament._count.invitations + adding;

    if (taken > capacity) {
      throw new ConflictException(
        `This tournament is full (${capacity} players).`,
      );
    }
  }

  private async asCreator(userId: string, tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: TOURNAMENT_INCLUDE,
    });

    if (
      !tournament ||
      !tournament.participants.some((p) => p.userId === userId)
    ) {
      throw new NotFoundException('This tournament does not exist.');
    }

    if (tournament.creatorId !== userId) {
      throw new ForbiddenException('Only the tournament creator can do this.');
    }

    if (tournament.status !== 'REGISTRATION') {
      throw new ConflictException('The tournament has already started.');
    }

    return tournament;
  }

  private async pendingInvitation(userId: string, invitationId: string) {
    const invitation = await this.prisma.tournamentInvitation.findFirst({
      where: {
        id: invitationId,
        inviteeId: userId,
        status: 'PENDING',
        tournament: { status: 'REGISTRATION' },
      },
      select: { tournamentId: true },
    });

    if (!invitation) {
      throw new NotFoundException('This invitation is no longer available.');
    }

    return invitation;
  }

  private async audience(tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        participants: { select: { userId: true } },
        invitations: {
          where: { status: 'PENDING' },
          select: { inviteeId: true },
        },
      },
    });

    return [
      ...(tournament?.participants.map((p) => p.userId) ?? []),
      ...(tournament?.invitations.map((i) => i.inviteeId) ?? []),
    ];
  }

  private async notify(tournamentId: string, extra: string[] = []) {
    const audience = [
      ...new Set([...(await this.audience(tournamentId)), ...extra]),
    ];
    this.realtime.emitToUsers(audience, RealtimeEvent.TournamentChanged, {
      tournamentId,
    });
    this.realtime.publishActivity(audience);
  }

  private async view(tournamentId: string) {
    const tournament: TournamentWithDetails =
      await this.prisma.tournament.findUniqueOrThrow({
        where: { id: tournamentId },
        include: TOURNAMENT_INCLUDE,
      });

    const userIds = [
      ...tournament.participants.map((p) => p.userId),
      ...tournament.invitations.map((i) => i.inviteeId),
      ...tournament.entries.flatMap((e) => e.members.map((m) => m.userId)),
    ];
    const ratings = await this.ratings.ratingsOf(
      [...new Set(userIds)],
      tournament.mode,
    );

    return toTournamentView(tournament, (id) =>
      Math.round(ratings.get(id)?.mmr ?? 0),
    );
  }
}
