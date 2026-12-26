import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Subject } from 'rxjs';
import { Mode, Prisma } from '@matchmaking/db';
import { InviteToPartyDto } from './dto/invite-to-party.dto';
import { RequestToJoinDto } from './dto/request-to-join.dto';
import {
  DEFAULT_PARTY_MODE,
  INCOMING_INVITATION_INCLUDE,
  JOIN_REQUEST_INCLUDE,
  MODE_TEAM_SIZE,
  PARTY_INCLUDE,
  toIncomingInvitationView,
  toJoinRequestView,
  toPartyView,
} from './party-view';
import { FRIEND_USER_SELECT, friendshipPairKey } from '../friends/friend-view';
import { FriendsService } from '../friends/friends.service';
import { isUniqueViolation, isWriteConflict } from '../prisma/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';
import { ACTIVE_TOURNAMENT_STATUSES } from '../tournaments/tournament-view';

type Tx = Prisma.TransactionClient;

export type RosterChange = { partyIds: string[]; userIds: string[] };

type LeftParty = { partyId: string; audience: string[] };

type Busy = 'tournament' | 'match';

@Injectable()
export class PartiesService {
  readonly rosterChanged$ = new Subject<RosterChange>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly friends: FriendsService,
  ) {}

  async get(userId: string) {
    const [membership, invitations, friendParties] = await Promise.all([
      this.prisma.partyMember.findUnique({
        where: { userId },
        select: { party: { include: PARTY_INCLUDE } },
      }),
      this.prisma.partyInvitation.findMany({
        where: { inviteeId: userId, status: 'PENDING' },
        include: INCOMING_INVITATION_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      this.friendParties(userId),
    ]);
    const friendIds = await this.friends.friendIds(userId);
    const activities = await this.activitiesOf(this.prisma, friendIds);

    return {
      party: membership ? toPartyView(membership.party) : null,
      invitations: invitations.map(toIncomingInvitationView),
      friendParties,
      friendActivities: [...activities].map(([friendId, activity]) => ({
        friendId,
        activity,
      })),
    };
  }

  async create(userId: string) {
    const dropped = await this.transaction(async (tx) => {
      if (await this.partyOf(tx, userId)) {
        throw new ConflictException('You are already in a party.');
      }

      await tx.party.create({
        data: {
          mode: DEFAULT_PARTY_MODE,
          leaderId: userId,
          members: { create: { userId } },
        },
      });
      return this.dropJoinRequests(tx, userId);
    });

    await this.notifyChanged([userId, ...dropped]);
    this.rosterChanged$.next({ partyIds: [], userIds: [userId] });
    return { success: true };
  }

  async invite(userId: string, { userId: inviteeId }: InviteToPartyDto) {
    if (inviteeId === userId) {
      throw new BadRequestException('You cannot invite yourself.');
    }

    await this.assertFriends(userId, inviteeId);

    const { audience, invitation, createdParty } = await this.transaction(
      async (tx) => {
        const currentParty = await this.partyOf(tx, userId);
        const party =
          currentParty ??
          (await tx.party.create({
            data: {
              mode: DEFAULT_PARTY_MODE,
              leaderId: userId,
              members: { create: { userId } },
            },
            include: { members: { select: { userId: true } } },
          }));

        if (party.leaderId !== userId) {
          throw new ForbiddenException(
            'Only the party leader can invite players.',
          );
        }

        if (party.members.some((member) => member.userId === inviteeId)) {
          throw new ConflictException('This player is already in your party.');
        }

        await this.assertOtherFree(tx, inviteeId);

        if (party.members.length >= MODE_TEAM_SIZE[party.mode]) {
          throw new ConflictException('Your party is full.');
        }

        const existing = await tx.partyInvitation.findUnique({
          where: { partyId_inviteeId: { partyId: party.id, inviteeId } },
          select: { status: true },
        });

        if (existing?.status === 'PENDING') {
          throw new ConflictException('This player is already invited.');
        }

        const created = await tx.partyInvitation.upsert({
          where: { partyId_inviteeId: { partyId: party.id, inviteeId } },
          create: { partyId: party.id, inviterId: userId, inviteeId },
          update: { status: 'PENDING', inviterId: userId },
          include: INCOMING_INVITATION_INCLUDE,
        });

        return {
          audience: [
            ...party.members.map((member) => member.userId),
            inviteeId,
            ...(currentParty ? [] : await this.dropJoinRequests(tx, userId)),
          ],
          invitation: created,
          createdParty: !currentParty,
        };
      },
    );

    await this.notifyChanged(audience);
    if (createdParty) {
      this.rosterChanged$.next({ partyIds: [], userIds: [userId] });
    }
    this.realtime.emitToUsers(
      [inviteeId],
      RealtimeEvent.PartyInvited,
      toIncomingInvitationView(invitation),
    );
    return { success: true };
  }

  async accept(userId: string, invitationId: string) {
    const { audience, partyIds } = await this.transaction(async (tx) => {
      const invitation = await tx.partyInvitation.findFirst({
        where: { id: invitationId, inviteeId: userId, status: 'PENDING' },
        include: {
          party: { include: { members: { select: { userId: true } } } },
        },
      });

      if (!invitation) {
        throw new NotFoundException('This invitation is no longer available.');
      }

      const { party } = invitation;

      if (party.members.length >= MODE_TEAM_SIZE[party.mode]) {
        throw new ConflictException('This party is full.');
      }

      await this.assertSelfFree(tx, userId);

      const previous = await this.leaveParty(tx, userId);

      const dropped = await this.dropJoinRequests(tx, userId);
      await tx.partyMember.create({ data: { partyId: party.id, userId } });
      await tx.partyInvitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED' },
      });

      const joined = await this.joinedParty(tx, party.id, previous);
      return { ...joined, audience: [...joined.audience, ...dropped] };
    });

    await this.notifyChanged([...audience, userId]);
    this.rosterChanged$.next({ partyIds, userIds: [userId] });
    return { success: true };
  }

  async decline(userId: string, invitationId: string) {
    const invitation = await this.prisma.partyInvitation.findFirst({
      where: { id: invitationId, inviteeId: userId, status: 'PENDING' },
      select: {
        partyId: true,
        inviterId: true,
        invitee: { select: FRIEND_USER_SELECT },
      },
    });
    const { count } = invitation
      ? await this.prisma.partyInvitation.updateMany({
          where: { id: invitationId, status: 'PENDING' },
          data: { status: 'DECLINED' },
        })
      : { count: 0 };

    if (!invitation || count === 0) {
      throw new NotFoundException('This invitation is no longer available.');
    }

    const audience = await this.audienceOf(this.prisma, invitation.partyId);
    await this.notifyChanged([...audience, userId]);
    this.realtime.emitToUsers(
      [invitation.inviterId],
      RealtimeEvent.PartyInviteDeclined,
      { invitee: invitation.invitee },
    );
    return { success: true };
  }

  async cancelInvitation(userId: string, invitationId: string) {
    const invitation = await this.prisma.partyInvitation.findFirst({
      where: {
        id: invitationId,
        status: 'PENDING',
        party: { leaderId: userId },
      },
      select: { partyId: true, inviteeId: true },
    });
    const { count } = invitation
      ? await this.prisma.partyInvitation.deleteMany({
          where: { id: invitationId, status: 'PENDING' },
        })
      : { count: 0 };

    if (!invitation || count === 0) {
      throw new NotFoundException('This invitation is no longer available.');
    }

    const audience = await this.audienceOf(this.prisma, invitation.partyId);
    await this.notifyChanged([...audience, invitation.inviteeId]);
    return { success: true };
  }

  async requestToJoin(userId: string, { partyId }: RequestToJoinDto) {
    const { leaderId, request } = await this.transaction(async (tx) => {
      const party = await tx.party.findUnique({
        where: { id: partyId },
        include: { members: { select: { userId: true } } },
      });

      if (!party) {
        throw new NotFoundException('This party no longer exists.');
      }

      const memberIds = party.members.map((member) => member.userId);

      if (memberIds.includes(userId)) {
        throw new ConflictException('You are already in this party.');
      }

      if (memberIds.length >= MODE_TEAM_SIZE[party.mode]) {
        throw new ConflictException('This party is full.');
      }

      await this.assertSelfFree(tx, userId);

      const friendsInParty = await tx.friendship.count({
        where: {
          status: 'ACCEPTED',
          pairKey: { in: memberIds.map((id) => friendshipPairKey(userId, id)) },
        },
      });

      if (friendsInParty === 0) {
        throw new BadRequestException("You can only join a friend's party.");
      }

      const existing = await tx.partyJoinRequest.findUnique({
        where: { partyId_requesterId: { partyId, requesterId: userId } },
        select: { id: true },
      });

      if (existing) {
        throw new ConflictException('You already asked to join this party.');
      }

      const created = await tx.partyJoinRequest.create({
        data: { partyId, requesterId: userId },
        include: JOIN_REQUEST_INCLUDE,
      });

      return { leaderId: party.leaderId, request: created };
    });

    await this.notifyChanged([
      ...(await this.audienceOf(this.prisma, partyId)),
      userId,
    ]);
    this.realtime.emitToUsers(
      [leaderId],
      RealtimeEvent.PartyJoinRequested,
      toJoinRequestView(request),
    );
    return { success: true };
  }

  async acceptJoinRequest(userId: string, requestId: string) {
    const { audience, partyIds, requesterId } = await this.transaction(
      async (tx) => {
        const request = await tx.partyJoinRequest.findFirst({
          where: { id: requestId, party: { leaderId: userId } },
          include: {
            party: { include: { members: { select: { userId: true } } } },
          },
        });

        if (!request) {
          throw new NotFoundException(
            'This join request is no longer available.',
          );
        }

        const { party, requesterId } = request;

        if (party.members.length >= MODE_TEAM_SIZE[party.mode]) {
          throw new ConflictException('Your party is full.');
        }

        await this.assertOtherFree(tx, requesterId);

        const previous = await this.leaveParty(tx, requesterId);

        const dropped = await this.dropJoinRequests(tx, requesterId);
        await tx.partyInvitation.updateMany({
          where: {
            partyId: party.id,
            inviteeId: requesterId,
            status: 'PENDING',
          },
          data: { status: 'ACCEPTED' },
        });
        await tx.partyMember.create({
          data: { partyId: party.id, userId: requesterId },
        });

        const joined = await this.joinedParty(tx, party.id, previous);
        return {
          ...joined,
          audience: [...joined.audience, ...dropped],
          requesterId,
        };
      },
    );

    await this.notifyChanged(audience);
    this.rosterChanged$.next({ partyIds, userIds: [requesterId] });
    return { success: true };
  }

  async cancelJoinRequest(userId: string, requestId: string) {
    const request = await this.prisma.partyJoinRequest.findFirst({
      where: { id: requestId, requesterId: userId },
      select: { partyId: true },
    });
    const audience = request
      ? await this.audienceOf(this.prisma, request.partyId)
      : [];
    const { count } = request
      ? await this.prisma.partyJoinRequest.deleteMany({
          where: { id: requestId, requesterId: userId },
        })
      : { count: 0 };

    if (count === 0) {
      throw new NotFoundException('This join request is no longer available.');
    }

    await this.notifyChanged([...audience, userId]);
    return { success: true };
  }

  async declineJoinRequest(userId: string, requestId: string) {
    const request = await this.prisma.partyJoinRequest.findFirst({
      where: { id: requestId, party: { leaderId: userId } },
      select: {
        partyId: true,
        requesterId: true,
        party: { select: { leader: { select: FRIEND_USER_SELECT } } },
      },
    });
    const { count } = request
      ? await this.prisma.partyJoinRequest.deleteMany({
          where: { id: requestId },
        })
      : { count: 0 };

    if (!request || count === 0) {
      throw new NotFoundException('This join request is no longer available.');
    }

    const audience = await this.audienceOf(this.prisma, request.partyId);
    await this.notifyChanged([...audience, request.requesterId]);
    this.realtime.emitToUsers(
      [request.requesterId],
      RealtimeEvent.PartyJoinDeclined,
      { leader: request.party.leader },
    );
    return { success: true };
  }

  async updateMode(userId: string, mode: Mode) {
    const audience = await this.transaction(async (tx) => {
      const party = await this.leaderPartyOf(tx, userId);

      if (party.members.length > MODE_TEAM_SIZE[mode]) {
        throw new BadRequestException(
          'Your party has too many players for this mode.',
        );
      }

      await tx.party.update({ where: { id: party.id }, data: { mode } });
      return {
        partyId: party.id,
        audience: await this.audienceOf(tx, party.id),
      };
    });

    await this.notifyChanged(audience.audience);
    this.rosterChanged$.next({ partyIds: [audience.partyId], userIds: [] });
    return { success: true };
  }

  async leave(userId: string) {
    const left = await this.transaction((tx) => this.leaveParty(tx, userId));

    if (!left) {
      throw new NotFoundException('You are not in a party.');
    }

    await this.notifyChanged(left.audience);
    this.rosterChanged$.next({ partyIds: [left.partyId], userIds: [] });
    return { success: true };
  }

  async kick(userId: string, memberId: string) {
    if (memberId === userId) {
      throw new BadRequestException('Use leave to exit your own party.');
    }

    const left = await this.transaction(async (tx) => {
      const party = await this.leaderPartyOf(tx, userId);

      if (!party.members.some((member) => member.userId === memberId)) {
        throw new NotFoundException('This player is not in your party.');
      }

      return this.leaveParty(tx, memberId);
    });

    if (left) {
      await this.notifyChanged(left.audience);
      this.rosterChanged$.next({ partyIds: [left.partyId], userIds: [] });
    }
    return { success: true };
  }

  async transferLeadership(userId: string, memberId: string) {
    if (memberId === userId) {
      throw new BadRequestException('You are already the party leader.');
    }

    const audience = await this.transaction(async (tx) => {
      const party = await this.leaderPartyOf(tx, userId);

      if (!party.members.some((member) => member.userId === memberId)) {
        throw new NotFoundException('This player is not in your party.');
      }

      await tx.party.update({
        where: { id: party.id },
        data: { leaderId: memberId },
      });
      return this.audienceOf(tx, party.id);
    });

    await this.notifyChanged(audience);
    return { success: true };
  }

  private async joinedParty(
    tx: Tx,
    partyId: string,
    previous: LeftParty | null,
  ) {
    return {
      audience: [
        ...(previous?.audience ?? []),
        ...(await this.audienceOf(tx, partyId)),
      ],
      partyIds: previous ? [previous.partyId, partyId] : [partyId],
    };
  }

  private async leaveParty(tx: Tx, userId: string): Promise<LeftParty | null> {
    const membership = await tx.partyMember.findUnique({
      where: { userId },
      select: { party: { select: { id: true, leaderId: true } } },
    });

    if (!membership) return null;

    const { party } = membership;
    const audience = await this.audienceOf(tx, party.id);
    const remaining = await tx.partyMember.findMany({
      where: { partyId: party.id, userId: { not: userId } },
      orderBy: { joinedAt: 'asc' },
      select: { userId: true },
    });

    if (remaining.length === 0) {
      await tx.party.delete({ where: { id: party.id } });
      return { partyId: party.id, audience };
    }

    await tx.partyMember.delete({ where: { userId } });

    if (party.leaderId === userId) {
      await tx.party.update({
        where: { id: party.id },
        data: { leaderId: remaining[0].userId },
      });
    }

    return { partyId: party.id, audience };
  }

  private async dropJoinRequests(tx: Tx, userId: string): Promise<string[]> {
    const requests = await tx.partyJoinRequest.findMany({
      where: { requesterId: userId },
      select: { partyId: true },
    });

    if (requests.length === 0) return [];

    const audiences = await Promise.all(
      requests.map((request) => this.audienceOf(tx, request.partyId)),
    );
    await tx.partyJoinRequest.deleteMany({ where: { requesterId: userId } });
    return audiences.flat();
  }

  private async partyOf(tx: Tx, userId: string) {
    const membership = await tx.partyMember.findUnique({
      where: { userId },
      select: {
        party: { include: { members: { select: { userId: true } } } },
      },
    });
    return membership?.party ?? null;
  }

  private async leaderPartyOf(tx: Tx, userId: string) {
    const party = await this.partyOf(tx, userId);

    if (!party) {
      throw new NotFoundException('You are not in a party.');
    }

    if (party.leaderId !== userId) {
      throw new ForbiddenException('Only the party leader can do this.');
    }

    return party;
  }

  private async audienceOf(tx: Tx, partyId: string): Promise<string[]> {
    const [members, invitations, joinRequests] = await Promise.all([
      tx.partyMember.findMany({
        where: { partyId },
        select: { userId: true },
      }),
      tx.partyInvitation.findMany({
        where: { partyId, status: 'PENDING' },
        select: { inviteeId: true },
      }),
      tx.partyJoinRequest.findMany({
        where: { partyId },
        select: { requesterId: true },
      }),
    ]);

    return [
      ...members.map((member) => member.userId),
      ...invitations.map((invitation) => invitation.inviteeId),
      ...joinRequests.map((request) => request.requesterId),
    ];
  }

  private async friendParties(userId: string) {
    const friendIds = await this.friends.friendIds(userId);

    if (friendIds.length === 0) return [];

    const memberships = await this.prisma.partyMember.findMany({
      where: { userId: { in: friendIds } },
      select: {
        userId: true,
        party: {
          select: {
            id: true,
            mode: true,
            _count: { select: { members: true } },
            joinRequests: {
              where: { requesterId: userId },
              select: { id: true },
            },
          },
        },
      },
    });

    return memberships.map(({ userId: friendId, party }) => ({
      friendId,
      partyId: party.id,
      mode: party.mode,
      size: MODE_TEAM_SIZE[party.mode],
      memberCount: party._count.members,
      requestId: party.joinRequests[0]?.id ?? null,
    }));
  }

  private async assertFriends(userId: string, otherId: string) {
    const friendship = await this.prisma.friendship.findUnique({
      where: { pairKey: friendshipPairKey(userId, otherId) },
      select: { status: true },
    });

    if (friendship?.status !== 'ACCEPTED') {
      throw new BadRequestException('You can only invite friends.');
    }
  }

  private async assertSelfFree(tx: Tx, userId: string) {
    const busy = await this.busyWith(tx, userId);

    if (busy === 'tournament') {
      throw new ConflictException(
        'Leave the tournament before joining a party.',
      );
    }
    if (busy === 'match') {
      throw new ConflictException('Finish your match before joining a party.');
    }
  }

  private async assertOtherFree(tx: Tx, userId: string) {
    const busy = await this.busyWith(tx, userId);

    if (busy) {
      throw new ConflictException(`This player is in a ${busy} right now.`);
    }
  }

  private async busyWith(tx: Tx, userId: string): Promise<Busy | null> {
    const busy = await this.activitiesOf(tx, [userId]);
    return busy.get(userId) ?? null;
  }

  private async activitiesOf(
    db: Tx,
    userIds: string[],
  ): Promise<Map<string, Busy>> {
    if (userIds.length === 0) return new Map();

    const [tournaments, matches] = await Promise.all([
      db.tournamentParticipant.findMany({
        where: {
          userId: { in: userIds },
          tournament: { status: { in: [...ACTIVE_TOURNAMENT_STATUSES] } },
        },
        select: { userId: true },
      }),
      db.matchTeamMember.findMany({
        where: {
          userId: { in: userIds },
          matchTeam: { match: { status: 'ONGOING' } },
        },
        select: { userId: true },
      }),
    ]);

    const busy = new Map<string, Busy>();
    for (const { userId } of tournaments) busy.set(userId, 'tournament');
    for (const { userId } of matches) {
      if (userId) busy.set(userId, 'match');
    }
    return busy;
  }

  private async transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (isWriteConflict(error) || isUniqueViolation(error)) {
        throw new ConflictException(
          'The party changed at the same time. Try again.',
        );
      }
      throw error;
    }
  }

  private async notifyChanged(userIds: string[]) {
    const audience = [...new Set(userIds)];
    const friendIds = await Promise.all(
      audience.map((id) => this.friends.friendIds(id)),
    );

    this.realtime.emitToUsers(
      [...new Set([...audience, ...friendIds.flat()])],
      RealtimeEvent.PartyChanged,
    );
  }
}
