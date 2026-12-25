import { Injectable } from '@nestjs/common';
import { Mode, Prisma } from '@matchmaking/db';
import { RatingStrategy, type SkillRating } from './rating-strategy';
import { PrismaService } from '../prisma/prisma.service';

type Db = Prisma.TransactionClient;

export type PlayerRating = SkillRating & { mmr: number };

export type RatingChange = { before: SkillRating; after: SkillRating };

@Injectable()
export class RatingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly strategy: RatingStrategy,
  ) {}

  async ratingsOf(
    userIds: string[],
    mode: Mode,
    db: Db = this.prisma,
  ): Promise<Map<string, PlayerRating>> {
    const rows = await db.userRating.findMany({
      where: { userId: { in: userIds }, mode },
      select: { userId: true, mu: true, sigma: true },
    });
    const stored = new Map(rows.map((row) => [row.userId, row]));

    return new Map(
      userIds.map((userId) => {
        const { mu, sigma } = stored.get(userId) ?? this.strategy.initial();
        return [userId, this.withMmr({ mu, sigma })];
      }),
    );
  }

  async mmrOf(userIds: string[], mode: Mode): Promise<number[]> {
    const ratings = await this.ratingsOf(userIds, mode);
    return userIds.map(
      (userId) =>
        ratings.get(userId)?.mmr ??
        this.strategy.displayed(this.strategy.initial()),
    );
  }

  async applyResult(
    tx: Db,
    mode: Mode,
    winnerIds: string[],
    loserIds: string[],
  ): Promise<Map<string, RatingChange>> {
    const current = await this.ratingsOf([...winnerIds, ...loserIds], mode, tx);
    const skillsOf = (ids: string[]) =>
      ids.map((id) => {
        const { mu, sigma } = current.get(id) ?? this.strategy.initial();
        return { mu, sigma };
      });

    const before = { winners: skillsOf(winnerIds), losers: skillsOf(loserIds) };
    const after = this.strategy.rateMatch(before);

    const outcomes = [
      ...winnerIds.map((userId, index) => ({
        userId,
        won: true,
        before: before.winners[index],
        after: after.winners[index],
      })),
      ...loserIds.map((userId, index) => ({
        userId,
        won: false,
        before: before.losers[index],
        after: after.losers[index],
      })),
    ];

    for (const { userId, won, after: rating } of outcomes) {
      await tx.userRating.upsert({
        where: { userId_mode: { userId, mode } },
        create: {
          userId,
          mode,
          mu: rating.mu,
          sigma: rating.sigma,
          gamesPlayed: 1,
          wins: won ? 1 : 0,
          losses: won ? 0 : 1,
        },
        update: {
          mu: rating.mu,
          sigma: rating.sigma,
          gamesPlayed: { increment: 1 },
          ...(won ? { wins: { increment: 1 } } : { losses: { increment: 1 } }),
        },
      });
    }

    return new Map(
      outcomes.map(({ userId, before: from, after: to }) => [
        userId,
        { before: from, after: to },
      ]),
    );
  }

  async listForUser(userId: string) {
    const rows = await this.prisma.userRating.findMany({ where: { userId } });

    return Object.values(Mode).map((mode) => {
      const row = rows.find((entry) => entry.mode === mode);
      const skill = row ?? this.strategy.initial();

      return {
        mode,
        mmr: this.displayedMmr(skill),
        gamesPlayed: row?.gamesPlayed ?? 0,
        wins: row?.wins ?? 0,
        losses: row?.losses ?? 0,
      };
    });
  }

  displayedMmr(skill: SkillRating): number {
    return Math.round(this.strategy.displayed(skill));
  }

  private withMmr(skill: SkillRating): PlayerRating {
    return { ...skill, mmr: this.strategy.displayed(skill) };
  }
}
