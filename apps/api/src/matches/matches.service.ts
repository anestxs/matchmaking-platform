import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Subject } from 'rxjs';
import type { Mode } from '@matchmaking/db';
import { MatchResultProvider } from './match-result-provider';
import { MATCH_INCLUDE, type MatchWithTeams, toMatchView } from './match-view';
import { PrismaService } from '../prisma/prisma.service';
import { type PlayerRating, RatingsService } from '../ratings/ratings.service';
import { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';

export type TeamDraft = { userId: string; partyId?: string }[];

export type FinishedMatch = { matchId: string; winnerUserIds: string[] };

const HISTORY_PAGE_SIZE = 20;

@Injectable()
export class MatchesService {
  readonly finished$ = new Subject<FinishedMatch>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ratings: RatingsService,
    private readonly results: MatchResultProvider,
    private readonly realtime: RealtimeService,
  ) {}

  async current(userId: string) {
    const match = await this.prisma.match.findFirst({
      where: {
        status: 'ONGOING',
        teams: { some: { members: { some: { userId } } } },
      },
      include: MATCH_INCLUDE,
    });

    return match ? this.view(match) : null;
  }

  async history(userId: string, cursor?: string) {
    const matches = await this.prisma.match.findMany({
      where: {
        status: 'COMPLETED',
        teams: { some: { members: { some: { userId } } } },
      },
      include: MATCH_INCLUDE,
      orderBy: { id: 'desc' },
      take: HISTORY_PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const page = matches.slice(0, HISTORY_PAGE_SIZE);

    return {
      items: page.map((match) => this.view(match)),
      nextCursor:
        matches.length > HISTORY_PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
    };
  }

  async get(userId: string, matchId: string) {
    return this.view(await this.visibleMatch(userId, matchId));
  }

  async finish(userId: string, matchId: string) {
    const match = await this.visibleMatch(userId, matchId);

    if (match.status === 'COMPLETED') return this.view(match);

    if (match.status === 'CANCELLED') {
      throw new ConflictException('This match was cancelled.');
    }

    const isCaptain = match.teams.some((team) => team.captainId === userId);
    const isOrganizer = match.tournamentMatch?.tournament.creatorId === userId;

    if (!isCaptain && !isOrganizer) {
      throw new ForbiddenException('Only a team captain can finish the game.');
    }

    const winnerTeamId = await this.results.winnerOf({
      id: match.id,
      teamIds: match.teams.map((team) => team.id),
    });

    const finished = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.match.updateMany({
        where: { id: match.id, status: 'ONGOING' },
        data: { status: 'COMPLETED', winnerTeamId },
      });

      if (count === 0) return false;

      const playersOf = (won: boolean) =>
        match.teams
          .filter((team) => (team.id === winnerTeamId) === won)
          .flatMap((team) => team.members)
          .flatMap((member) => member.userId ?? []);

      if (match.tournamentMatch) return true;

      const changes = await this.ratings.applyResult(
        tx,
        match.mode,
        playersOf(true),
        playersOf(false),
      );

      for (const team of match.teams) {
        for (const member of team.members) {
          const change = member.userId ? changes.get(member.userId) : null;
          if (!change) continue;

          await tx.matchTeamMember.update({
            where: { id: member.id },
            data: { muAfter: change.after.mu, sigmaAfter: change.after.sigma },
          });
        }
      }

      return true;
    });

    const result = await this.prisma.match.findUniqueOrThrow({
      where: { id: match.id },
      include: MATCH_INCLUDE,
    });

    if (finished) {
      this.finished$.next({
        matchId: result.id,
        winnerUserIds: result.teams
          .filter((team) => team.id === result.winnerTeamId)
          .flatMap((team) => team.members.flatMap((m) => m.userId ?? [])),
      });
      this.realtime.publishActivity(this.participantIds(result));
      this.realtime.emitToUsers(
        this.participantIds(result),
        RealtimeEvent.MatchFinished,
        { matchId: result.id, winnerTeamId: result.winnerTeamId },
      );
    }

    return this.view(result);
  }

  async create(mode: Mode, teams: TeamDraft[]): Promise<string> {
    const players = teams.flat();
    const ratings = await this.ratings.ratingsOf(
      players.map((player) => player.userId),
      mode,
    );
    const partyIds = [
      ...new Set(players.flatMap((player) => player.partyId ?? [])),
    ];
    const existingParties = new Set(
      (
        await this.prisma.party.findMany({
          where: { id: { in: partyIds } },
          select: { id: true },
        })
      ).map((party) => party.id),
    );

    const ratingOf = (userId: string): PlayerRating => {
      const rating = ratings.get(userId);
      if (!rating) throw new Error(`No rating for player ${userId}.`);
      return rating;
    };

    const matchId = await this.prisma.$transaction(async (tx) => {
      const match = await tx.match.create({
        data: { mode, status: 'ONGOING' },
        select: { id: true },
      });

      for (const team of teams) {
        const rated = team.map((player) => ({
          ...player,
          rating: ratingOf(player.userId),
        }));
        const captain = rated.reduce((top, player) =>
          player.rating.mmr > top.rating.mmr ? player : top,
        );
        const avgMmr =
          rated.reduce((sum, player) => sum + player.rating.mmr, 0) /
          rated.length;

        await tx.matchTeam.create({
          data: {
            matchId: match.id,
            captainId: captain.userId,
            avgMmr: Math.round(avgMmr),
            members: {
              create: rated.map((player) => ({
                userId: player.userId,
                originPartyId:
                  player.partyId && existingParties.has(player.partyId)
                    ? player.partyId
                    : null,
                muBefore: player.rating.mu,
                sigmaBefore: player.rating.sigma,
              })),
            },
          },
        });
      }

      return match.id;
    });

    this.realtime.publishActivity(players.map((player) => player.userId));
    return matchId;
  }

  private async visibleMatch(
    userId: string,
    matchId: string,
  ): Promise<MatchWithTeams> {
    const match = await this.prisma.match.findFirst({
      where: {
        id: matchId,
        OR: [
          { teams: { some: { members: { some: { userId } } } } },
          { tournamentMatch: { tournament: { creatorId: userId } } },
        ],
      },
      include: MATCH_INCLUDE,
    });

    if (!match) throw new NotFoundException('This match does not exist.');

    return match;
  }

  private participantIds(match: MatchWithTeams): string[] {
    return match.teams.flatMap((team) =>
      team.members.flatMap((member) => member.userId ?? []),
    );
  }

  private view(match: MatchWithTeams) {
    return toMatchView(match, (skill) => this.ratings.displayedMmr(skill));
  }
}
