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

export type FriendRequestResult = { status: 'pending' | 'accepted' };

@Injectable()
export class FriendsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const rows = await this.prisma.friendship.findMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
      include: FRIENDSHIP_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });

    const friends = rows
      .filter((row) => row.status === 'ACCEPTED')
      .map((row) => toFriendView(row, userId))
      .sort((a, b) => a.user.nickname.localeCompare(b.user.nickname));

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
    const { count } = await this.prisma.friendship.updateMany({
      where: { id: friendshipId, addresseeId: userId, status: 'PENDING' },
      data: { status: 'ACCEPTED' },
    });

    if (count === 0) {
      throw new NotFoundException('This friend request no longer exists.');
    }

    return { success: true };
  }

  async remove(userId: string, friendshipId: string) {
    const { count } = await this.prisma.friendship.deleteMany({
      where: {
        id: friendshipId,
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
    });

    if (count === 0) {
      throw new NotFoundException('This friend or request no longer exists.');
    }

    return { success: true };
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
    return { status: 'accepted' };
  }
}
