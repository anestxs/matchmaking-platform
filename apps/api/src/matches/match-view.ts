import type { Prisma } from '@matchmaking/db';
import { FRIEND_USER_SELECT } from '../friends/friend-view';
import type { SkillRating } from '../ratings/rating-strategy';

export const MATCH_INCLUDE = {
  tournamentMatch: {
    select: { tournamentId: true, tournament: { select: { creatorId: true } } },
  },
  teams: {
    orderBy: { id: 'asc' },
    include: {
      members: {
        orderBy: { joinedAt: 'asc' },
        include: { user: { select: FRIEND_USER_SELECT } },
      },
    },
  },
} satisfies Prisma.MatchInclude;

export type MatchWithTeams = Prisma.MatchGetPayload<{
  include: typeof MATCH_INCLUDE;
}>;

export function toMatchView(
  match: MatchWithTeams,
  mmrOf: (skill: SkillRating) => number,
) {
  return {
    id: match.id,
    mode: match.mode,
    status: match.status,
    tournamentId: match.tournamentMatch?.tournamentId ?? null,
    winnerTeamId: match.winnerTeamId,
    createdAt: match.createdAt,
    finishedAt: match.status === 'COMPLETED' ? match.updatedAt : null,
    teams: match.teams.map((team) => ({
      id: team.id,
      captainId: team.captainId,
      avgMmr: team.avgMmr,
      members: team.members.map((member) => ({
        user: member.user,
        mmrBefore: mmrOf({ mu: member.muBefore, sigma: member.sigmaBefore }),
        mmrAfter:
          member.muAfter === null || member.sigmaAfter === null
            ? null
            : mmrOf({ mu: member.muAfter, sigma: member.sigmaAfter }),
      })),
    })),
  };
}
