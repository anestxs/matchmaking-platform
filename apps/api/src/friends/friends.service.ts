import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { FriendshipModel } from '@matchmaking/db';
import { SendFriendRequestDto } from './dto/send-friend-request.dto';
import {
  FRIENDSHIP_INCLUDE,
  friendshipPairKey,
  toFriendView,
} from './friend-view';
import { isUniqueViolation } from '../prisma/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';

export type FriendRequestResult = { status: 'pending' | 'accepted' };

@Injectable()
export class FriendsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  async list(userId: string) {
    const rows = await this.prisma.friendship.findMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
      include: FRIENDSHIP_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });

    const accepted = rows
      .filter((row) => row.status === 'ACCEPTED')
      .map((row) => toFriendView(row, userId));

    const online = await this.realtime.onlineUserIds(
      accepted.map((entry) => entry.user.id),
    );

    const friends = accepted
      .map((entry) => ({ ...entry, online: online.has(entry.user.id) }))
      .sort(
        (a, b) =>
          Number(b.online) - Number(a.online) ||
          a.user.nickname.localeCompare(b.user.nickname),
      );

    const incoming = rows
      .filter((row) => row.status === 'PENDING' && row.addresseeId === userId)
      .map((row) => toFriendView(row, userId));

    const outgoing = rows
      .filter((row) => row.status === 'PENDING' && row.requesterId === userId)
      .map((row) => toFriendView(row, userId));

    return { friends, incoming, outgoing };
  }

  async sendRequest(
    userId: string,
    { nickname, tag }: SendFriendRequestDto,
  ): Promise<FriendRequestResult> {
    const target = await this.prisma.user.findUnique({
      where: { nickname_tag: { nickname: nickname.toLowerCase(), tag } },
      select: { id: true },
    });

    if (!target) {
      throw new NotFoundException('No player with this nickname and tag.');
    }

    if (target.id === userId) {
      throw new BadRequestException('You cannot add yourself as a friend.');
    }

    const pairKey = friendshipPairKey(userId, target.id);
    const existing = await this.prisma.friendship.findUnique({
      where: { pairKey },
    });

    if (existing) {
      return this.resolveExisting(existing, userId);
    }

    try {
      await this.prisma.friendship.create({
        data: { requesterId: userId, addresseeId: target.id, pairKey },
      });
      this.notifyChanged(userId, target.id);
      return { status: 'pending' };
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }

      const concurrent = await this.prisma.friendship.findUnique({
        where: { pairKey },
      });

      if (!concurrent) {
        throw error;
      }
      return this.resolveExisting(concurrent, userId);
    }
  }

  async accept(userId: string, friendshipId: string) {
    const request = await this.prisma.friendship.findFirst({
      where: { id: friendshipId, addresseeId: userId, status: 'PENDING' },
      select: { requesterId: true },
    });
    const { count } = request
      ? await this.prisma.friendship.updateMany({
          where: { id: friendshipId, status: 'PENDING' },
          data: { status: 'ACCEPTED' },
        })
      : { count: 0 };

    if (!request || count === 0) {
      throw new NotFoundException('This friend request no longer exists.');
    }

    this.notifyChanged(request.requesterId, userId);
    return { success: true };
  }

  async remove(userId: string, friendshipId: string) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        id: friendshipId,
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      select: { requesterId: true, addresseeId: true },
    });
    const { count } = friendship
      ? await this.prisma.friendship.deleteMany({ where: { id: friendshipId } })
      : { count: 0 };

    if (!friendship || count === 0) {
      throw new NotFoundException('This friend or request no longer exists.');
    }

    this.notifyChanged(friendship.requesterId, friendship.addresseeId);
    return { success: true };
  }

  async friendIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      select: { requesterId: true, addresseeId: true },
    });

    return rows.map((row) =>
      row.requesterId === userId ? row.addresseeId : row.requesterId,
    );
  }

  async friendIdsOf(userIds: string[]): Promise<string[]> {
    const ids = new Set(userIds);
    const rows = await this.prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [
          { requesterId: { in: userIds } },
          { addresseeId: { in: userIds } },
        ],
      },
      select: { requesterId: true, addresseeId: true },
    });

    return [
      ...new Set(
        rows.flatMap((row) => [
          ...(ids.has(row.requesterId) ? [row.addresseeId] : []),
          ...(ids.has(row.addresseeId) ? [row.requesterId] : []),
        ]),
      ),
    ];
  }

  private async resolveExisting(
    friendship: FriendshipModel,
    userId: string,
  ): Promise<FriendRequestResult> {
    if (friendship.status === 'ACCEPTED') {
      throw new ConflictException('You are already friends.');
    }

    if (friendship.requesterId === userId) {
      throw new ConflictException('Friend request already sent.');
    }

    await this.prisma.friendship.updateMany({
      where: { id: friendship.id, status: 'PENDING' },
      data: { status: 'ACCEPTED' },
    });
    this.notifyChanged(friendship.requesterId, friendship.addresseeId);
    return { status: 'accepted' };
  }

  private notifyChanged(...userIds: string[]) {
    this.realtime.emitToUsers(userIds, RealtimeEvent.FriendsChanged);
  }
}
