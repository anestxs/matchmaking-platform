import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.module';

interface RefreshPayload {
  sub: string;
  sid: string;
  jti: string;
}

interface SessionRecord {
  userId: string;
  jti: string;
  device?: string | null;
  createdAt?: number;
  lastUsedAt?: number;
}

export interface SessionView {
  id: string;
  device: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  current: boolean;
}

export interface EmailChange {
  userId: string;
  newEmail: string;
}

interface LinkTokenPayload {
  sub: string;
  jti: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async issueAccessToken(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId });
  }

  async issueRefreshToken(
    userId: string,
    device: string | null = null,
  ): Promise<string> {
    const sid = randomUUID();
    const jti = randomUUID();
    const now = Date.now();

    await this.storeSession(sid, {
      userId,
      jti,
      device,
      createdAt: now,
      lastUsedAt: now,
    });
    return this.signRefreshToken(userId, sid, jti);
  }

  async listSessions(
    userId: string,
    currentSid?: string,
  ): Promise<SessionView[]> {
    const indexKey = this.userSessionsKey(userId);
    const now = Math.floor(Date.now() / 1000);
    const sids = await this.redis.zrangebyscore(indexKey, now, '+inf');

    if (sids.length === 0) return [];

    const raws = await this.redis.mget(sids.map((sid) => this.sessionKey(sid)));
    const toIso = (value?: number) =>
      value === undefined ? null : new Date(value).toISOString();

    return sids
      .flatMap((sid, index) => {
        const raw = raws[index];
        if (!raw) return [];

        const session = JSON.parse(raw) as SessionRecord;
        return [
          {
            id: sid,
            device: session.device ?? null,
            createdAt: toIso(session.createdAt),
            lastUsedAt: toIso(session.lastUsedAt),
            current: sid === currentSid,
          },
        ];
      })
      .sort(
        (a, b) =>
          Number(b.current) - Number(a.current) ||
          (b.lastUsedAt ?? '').localeCompare(a.lastUsedAt ?? ''),
      );
  }

  async revokeSession(userId: string, sid: string): Promise<void> {
    const score = await this.redis.zscore(this.userSessionsKey(userId), sid);

    if (score === null) {
      throw new NotFoundException('This session has already ended.');
    }

    await this.removeSession(sid, userId);
  }

  async revokeRefreshToken(token: string): Promise<void> {
    try {
      const payload = await this.jwt.verifyAsync<RefreshPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      await this.removeSession(payload.sid, payload.sub);
    } catch {
      return;
    }
  }

  private sessionKey(sid: string): string {
    return `refresh_session:${sid}`;
  }

  private userSessionsKey(userId: string): string {
    return `user_sessions:${userId}`;
  }

  private refreshTtlSeconds(): number {
    return Number(this.config.getOrThrow('JWT_REFRESH_TTL'));
  }

  private async storeSession(sid: string, session: SessionRecord) {
    const ttl = this.refreshTtlSeconds();
    const now = Math.floor(Date.now() / 1000);
    const indexKey = this.userSessionsKey(session.userId);

    await this.redis
      .multi()
      .set(this.sessionKey(sid), JSON.stringify(session), 'EX', ttl)
      .zadd(indexKey, now + ttl, sid)
      .zremrangebyscore(indexKey, '-inf', now)
      .expire(indexKey, ttl)
      .exec();
  }

  private async removeSession(sid: string, userId: string) {
    const indexKey = this.userSessionsKey(userId);

    await this.redis
      .multi()
      .del(this.sessionKey(sid))
      .zrem(indexKey, sid)
      .exec();
  }

  private signRefreshToken(userId: string, sid: string, jti: string) {
    return this.jwt.signAsync(
      { sub: userId, sid, jti },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.refreshTtlSeconds(),
      },
    );
  }

  async rotateRefreshToken(
    token: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    const raw = await this.redis.get(this.sessionKey(payload.sid));
    if (!raw) {
      throw new UnauthorizedException('Session expired.');
    }
    const session = JSON.parse(raw) as SessionRecord;

    if (session.jti !== payload.jti) {
      await this.removeSession(payload.sid, session.userId);
      throw new UnauthorizedException('Refresh token reuse detected.');
    }

    const newJti = randomUUID();
    await this.storeSession(payload.sid, {
      ...session,
      jti: newJti,
      lastUsedAt: Date.now(),
    });
    const refreshToken = await this.signRefreshToken(
      session.userId,
      payload.sid,
      newJti,
    );
    const accessToken = await this.issueAccessToken(session.userId);
    return { accessToken, refreshToken };
  }

  async issueLinkToken(userId: string): Promise<string> {
    const jti = randomUUID();
    await this.redis.set(
      this.linkTokenKey(jti),
      userId,
      'EX',
      this.linkTtlSeconds(),
    );

    return this.jwt.signAsync(
      { sub: userId, jti },
      {
        secret: this.config.getOrThrow<string>('JWT_LINK_SECRET'),
        expiresIn: this.linkTtlSeconds(),
      },
    );
  }

  async isLinkTokenActive(token: string): Promise<boolean> {
    const payload = await this.decodeLinkToken(token).catch(() => null);
    if (!payload) return false;

    return (await this.redis.exists(this.linkTokenKey(payload.jti))) === 1;
  }

  async verifyLinkToken(token: string): Promise<string> {
    const payload = await this.decodeLinkToken(token);

    const deleted = await this.redis.del(this.linkTokenKey(payload.jti));
    if (deleted === 0) {
      throw new UnauthorizedException('Link token already used.');
    }

    return payload.sub;
  }

  private async decodeLinkToken(token: string): Promise<LinkTokenPayload> {
    try {
      return await this.jwt.verifyAsync<LinkTokenPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_LINK_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired link token.');
    }
  }

  private linkTokenKey(jti: string) {
    return `link_token:${jti}`;
  }
  private linkTtlSeconds(): number {
    return Number(this.config.getOrThrow('JWT_LINK_TTL'));
  }

  async revokeAllSessions(userId: string, exceptSid?: string): Promise<void> {
    const indexKey = this.userSessionsKey(userId);
    const sids = await this.redis.zrange(indexKey, 0, -1);
    const toRevoke = sids.filter((sid) => sid !== exceptSid);

    if (toRevoke.length === 0) {
      return;
    }

    const pipeline = this.redis.multi();
    for (const sid of toRevoke) {
      pipeline.del(this.sessionKey(sid));
    }
    pipeline.zrem(indexKey, ...toRevoke);
    await pipeline.exec();
  }

  async readSessionId(token: string | undefined): Promise<string | undefined> {
    if (!token) {
      return undefined;
    }

    try {
      const payload = await this.jwt.verifyAsync<RefreshPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      return payload.sid;
    } catch {
      return undefined;
    }
  }

  async issueOneTimeToken(
    prefix: string,
    value: string,
    ttlSeconds: number,
  ): Promise<string> {
    const token = randomBytes(32).toString('base64url');

    await this.redis.set(
      this.oneTimeTokenKey(prefix, token),
      value,
      'EX',
      ttlSeconds,
    );

    return token;
  }

  async consumeOneTimeToken(
    prefix: string,
    token: string,
  ): Promise<string | null> {
    return await this.redis.getdel(this.oneTimeTokenKey(prefix, token));
  }

  private oneTimeTokenKey(prefix: string, token: string): string {
    const hash = createHash('sha256').update(token).digest('hex');

    return `${prefix}:${hash}`;
  }

  async issueEmailVerificationToken(userId: string): Promise<string> {
    return this.issueOneTimeToken(
      'email_verification',
      userId,
      this.emailVerificationTtlSeconds(),
    );
  }

  async consumeEmailVerificationToken(token: string): Promise<string> {
    const userId = await this.consumeOneTimeToken('email_verification', token);

    if (!userId) {
      throw new BadRequestException('Invalid or expired verification token.');
    }

    return userId;
  }

  private emailVerificationTtlSeconds(): number {
    return Number(this.config.getOrThrow<string>('EMAIL_VERIFICATION_TTL'));
  }

  async issuePasswordResetToken(userId: string): Promise<string> {
    return this.issueOneTimeToken(
      'password_reset',
      userId,
      this.passwordResetTtlSeconds(),
    );
  }

  async consumePasswordResetToken(token: string): Promise<string> {
    const userId = await this.consumeOneTimeToken('password_reset', token);

    if (!userId) {
      throw new BadRequestException('Invalid or expired password reset token.');
    }

    return userId;
  }

  private passwordResetTtlSeconds(): number {
    return Number(this.config.getOrThrow<string>('PASSWORD_RESET_TTL'));
  }

  async issueEmailChangeToken(
    userId: string,
    newEmail: string,
  ): Promise<string> {
    const change: EmailChange = { userId, newEmail };

    return this.issueOneTimeToken(
      'email_change',
      JSON.stringify(change),
      this.emailVerificationTtlSeconds(),
    );
  }

  async consumeEmailChangeToken(token: string): Promise<EmailChange> {
    const value = await this.consumeOneTimeToken('email_change', token);

    if (!value) {
      throw new BadRequestException('Invalid or expired email change token.');
    }

    return JSON.parse(value) as EmailChange;
  }
}
