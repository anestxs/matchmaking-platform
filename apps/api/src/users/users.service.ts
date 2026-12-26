import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { AVATAR_MAX_BYTES, toAvatarImage } from './avatar-image';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PUBLIC_USER_INCLUDE, toPublicUser } from './public-user';
import { ChatService } from '../chat/chat.service';
import { TournamentsService } from '../tournaments/tournaments.service';
import { FRIEND_USER_SELECT } from '../friends/friend-view';
import { isRecordNotFound, isUniqueViolation } from '../prisma/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { RatingsService } from '../ratings/ratings.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly ratings: RatingsService,
    private readonly chat: ChatService,
    private readonly tournaments: TournamentsService,
  ) {}

  async profile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { ...FRIEND_USER_SELECT, createdAt: true },
    });

    if (!user) {
      throw new NotFoundException('This player does not exist.');
    }

    return { user, ratings: await this.ratings.listForUser(userId) };
  }

  async updateProfile(userId: string, { nickname, tag }: UpdateProfileDto) {
    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: {
          nickname: nickname.toLowerCase(),
          tag,
          displayName: nickname,
        },
        include: PUBLIC_USER_INCLUDE,
      });

      return toPublicUser(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('This nickname and tag are already taken.');
      }
      throw error;
    }
  }

  async deleteAccount(userId: string) {
    await this.prisma.$transaction(async (tx) => {
      await this.chat.handleUserDeleted(tx, userId);
      await this.tournaments.handleUserDeleted(tx, userId);
      await tx.user.delete({ where: { id: userId } });
    });
  }

  async updateAvatar(userId: string, file: Buffer) {
    const previousUrl = await this.currentAvatarUrl(userId);
    const image = await toAvatarImage(file);
    const avatarUrl = await this.storage.upload(
      `${userId}/${randomUUID()}.webp`,
      image,
      'image/webp',
    );

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: { avatarUrl },
        include: PUBLIC_USER_INCLUDE,
      });

      await this.deleteStoredAvatar(previousUrl);
      return toPublicUser(user);
    } catch (error) {
      await this.deleteStoredAvatar(avatarUrl);

      if (isRecordNotFound(error)) {
        throw new UnauthorizedException('User not found.');
      }
      throw error;
    }
  }

  async importAvatarIfMissing(userId: string, url: string) {
    try {
      if (await this.currentAvatarUrl(userId)) {
        return;
      }

      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const image = Buffer.from(await response.arrayBuffer());

      if (image.length > AVATAR_MAX_BYTES) {
        throw new Error('Image is too large.');
      }

      await this.updateAvatar(userId, image);
    } catch (error) {
      this.logger.warn(
        `Avatar import for user ${userId} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async removeAvatar(userId: string) {
    const previousUrl = await this.currentAvatarUrl(userId);

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null },
      include: PUBLIC_USER_INCLUDE,
    });

    await this.deleteStoredAvatar(previousUrl);
    return toPublicUser(user);
  }

  private async currentAvatarUrl(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarUrl: true },
    });

    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    return user.avatarUrl;
  }

  private async deleteStoredAvatar(url: string | null) {
    const key = url ? this.storage.keyFromUrl(url) : null;

    if (!key) {
      return;
    }

    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(
        `Avatar object "${key}" was not deleted: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
