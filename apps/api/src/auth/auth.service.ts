import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { randomInt } from 'crypto';
import { Profile } from 'passport-discord';
import { Prisma } from '@matchmaking/db';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { OAuthLinkException } from './exceptions/oauth-link.exception';
import { OAuthLoginException } from './exceptions/oauth-login.exception';
import { TokenService } from './token.service';
import { MailService } from '../mail/mail.service';
import { resetPasswordTemplate, verifyEmailTemplate } from '../mail/templates';

const ACCOUNT_INCLUDE = {
  oauthAccounts: { select: { provider: true } },
} satisfies Prisma.UserInclude;

type UserWithAccounts = Prisma.UserGetPayload<{
  include: typeof ACCOUNT_INCLUDE;
}>;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async register({ nickname, tag, password, email }: RegisterDto) {
    const passwordHash = await argon2.hash(password);

    try {
      const user = await this.prisma.user.create({
        data: {
          nickname: nickname.toLowerCase(),
          tag,
          displayName: nickname,
          email: email?.toLowerCase(),
          passwordHash,
        },
        include: ACCOUNT_INCLUDE,
      });
      const accessToken = await this.tokens.issueAccessToken(user.id);
      const refreshToken = await this.tokens.issueRefreshToken(user.id);

      return { user: this.toPublicUser(user), accessToken, refreshToken };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = error.meta?.target as string[] | undefined;

        if (target?.includes('email')) {
          throw new ConflictException('Email is already in use.');
        }
        throw new ConflictException('This nickname and tag are already taken.');
      }
      throw error;
    }
  }

  async login({ identifier, password }: LoginDto) {
    const user = await this.findByIdentifier(identifier);

    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const passwordMatches = await argon2.verify(hash, password);

    if (!user || !user.passwordHash || !passwordMatches) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const accessToken = await this.tokens.issueAccessToken(user.id);
    const refreshToken = await this.tokens.issueRefreshToken(user.id);

    return { user: this.toPublicUser(user), accessToken, refreshToken };
  }

  async logout(refreshToken: string | undefined) {
    if (refreshToken) {
      await this.tokens.revokeRefreshToken(refreshToken);
    }
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: ACCOUNT_INCLUDE,
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.toPublicUser(user);
  }

  async refresh(refreshToken: string) {
    return this.tokens.rotateRefreshToken(refreshToken);
  }

  private async findByIdentifier(identifier: string) {
    if (identifier.includes('#')) {
      const [nickname, tag] = identifier.split('#');
      return this.prisma.user.findUnique({
        where: { nickname_tag: { nickname: nickname.toLowerCase(), tag } },
        include: ACCOUNT_INCLUDE,
      });
    }

    return this.prisma.user.findUnique({
      where: { email: identifier.toLowerCase() },
      include: ACCOUNT_INCLUDE,
    });
  }

  private toPublicUser({
    passwordHash,
    oauthAccounts,
    ...profile
  }: UserWithAccounts) {
    return {
      ...profile,
      hasPassword: !!passwordHash,
      providers: oauthAccounts.map((account) => account.provider),
    };
  }

  private dummyHash: string | null = null;
  private async getDummyHash(): Promise<string> {
    if (!this.dummyHash) {
      this.dummyHash = await argon2.hash('timing-attack-placeholder');
    }
    return this.dummyHash;
  }

  async validateDiscordUser(profile: Profile) {
    const { id: discordId, username, global_name, email } = profile;

    const account = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: 'DISCORD',
          providerAccountId: discordId,
        },
      },
    });

    if (account) {
      return { userId: account.userId };
    }

    if (!email) {
      throw new OAuthLoginException(
        'email_missing',
        'Email is required for Discord authentication. Please ensure your Discord account has a verified email address.',
      );
    }

    const sanitedNickname = this.nicknameSanitizer(username);

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const tag = this.generateTag();

        const user = await this.prisma.user.create({
          data: {
            nickname: sanitedNickname,
            tag: tag,
            email: email.toLowerCase(),
            displayName: global_name ?? sanitedNickname,
            emailVerifiedAt: new Date(),
            oauthAccounts: {
              create: {
                provider: 'DISCORD',
                providerAccountId: discordId,
              },
            },
          },
        });
        return { userId: user.id };
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          const target = error.meta?.target as string[] | undefined;

          if (target?.includes('email')) {
            throw new OAuthLoginException(
              'email_taken',
              'Email is already in use.',
            );
          }
          continue; // Retry on unique constraint violation for nickname and tag
        }
        throw error;
      }
    }
    throw new ConflictException(
      'Failed to generate a unique nickname and tag after multiple attempts.',
    );
  }

  private generateTag(): string {
    return randomInt(0, 10000).toString().padStart(4, '0');
  }

  private nicknameSanitizer(nickname: string | undefined): string {
    const sanitizedNickname =
      nickname
        ?.replace(/[^a-zA-Z0-9_]/g, '')
        .slice(0, 20)
        .toLowerCase() || 'user';
    return sanitizedNickname.length < 3
      ? sanitizedNickname.padEnd(3, '0')
      : sanitizedNickname;
  }

  async setPassword(userId: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    if (user.passwordHash) {
      throw new ConflictException('Password is already set.');
    }

    const passwordHash = await argon2.hash(newPassword);

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
      include: ACCOUNT_INCLUDE,
    });

    return this.toPublicUser(updatedUser);
  }

  async linkDiscordAccount(userId: string, profile: Profile) {
    try {
      await this.prisma.oAuthAccount.create({
        data: {
          userId,
          provider: 'DISCORD',
          providerAccountId: profile.id,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.oAuthAccount.findUnique({
          where: { userId_provider: { userId, provider: 'DISCORD' } },
        });

        if (existing) {
          throw new OAuthLinkException(
            'already_linked',
            'This user already has a linked Discord account.',
          );
        }

        throw new OAuthLinkException(
          'account_taken',
          'This Discord account is already linked to another user.',
        );
      }

      throw error;
    }
  }

  async unlinkDiscordAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { oauthAccounts: true },
    });

    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    const hasPassword = user.passwordHash !== null;

    const hasOtherProvider = user.oauthAccounts.some(
      (a) => a.provider !== 'DISCORD',
    );

    if (!hasPassword && !hasOtherProvider) {
      throw new ConflictException(
        'Cannot unlink your only login method. Set a password first.',
      );
    }

    const hasDiscordAccount = user.oauthAccounts.some(
      (a) => a.provider === 'DISCORD',
    );

    if (!hasDiscordAccount) {
      throw new NotFoundException(
        'No linked Discord account found for this user.',
      );
    }

    await this.prisma.oAuthAccount.delete({
      where: { userId_provider: { userId, provider: 'DISCORD' } },
    });

    return { success: true, message: 'Discord account unlinked successfully.' };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    currentSid?: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    if (!user.passwordHash) {
      throw new ConflictException(
        'No password is set for this account. Set a password first.',
      );
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        'New password must be different from the current password.',
      );
    }

    const isCurrentPasswordValid = await argon2.verify(
      user.passwordHash,
      currentPassword,
    );

    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect.');
    }

    const passwordHash = await argon2.hash(newPassword);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
      },
    });

    await this.tokens.revokeAllSessions(userId, currentSid);

    return { success: true, message: 'Password changed successfully.' };
  }

  async requestEmailVerification(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    if (!user.email) {
      throw new ConflictException('No email address is set for this account.');
    }

    if (user.emailVerifiedAt) {
      throw new ConflictException('Email is already verified.');
    }

    const token = await this.tokens.issueEmailVerificationToken(userId);
    const url = `${this.config.getOrThrow<string>('FRONTEND_URL')}/verify-email?token=${token}`;

    await this.mail.send(user.email, verifyEmailTemplate(url));

    return { success: true, message: 'Verification email sent.' };
  }

  async verifyEmail(token: string) {
    const userId = await this.tokens.consumeEmailVerificationToken(token);

    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date() },
    });

    return { success: true, message: 'Email verified successfully.' };
  }

  async forgotPassword(email: string) {
    const response = {
      success: true,
      message:
        'If an account with that email exists, a password reset link has been sent.',
    };

    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user?.email || !user?.emailVerifiedAt) {
      return response;
    }

    const token = await this.tokens.issuePasswordResetToken(user.id);
    const url = `${this.config.getOrThrow<string>('FRONTEND_URL')}/reset-password?token=${token}`;

    try {
      await this.mail.send(user.email, resetPasswordTemplate(url));
    } catch {
      this.logger.error(
        `Failed to send password reset email to user ${user.id}.`,
      );
    }

    return response;
  }

  async resetPassword(token: string, newPassword: string) {
    const userId = await this.tokens.consumePasswordResetToken(token);
    const passwordHash = await argon2.hash(newPassword);

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await this.tokens.revokeAllSessions(userId);

    return { success: true, message: 'Password reset successfully.' };
  }
}
