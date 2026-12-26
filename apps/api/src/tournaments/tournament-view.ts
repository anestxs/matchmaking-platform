import type { Prisma, TournamentRole } from '@matchmaking/db';
import { averageMmr } from './bracket';
import { FRIEND_USER_SELECT } from '../friends/friend-view';
import { MODE_TEAM_SIZE } from '../parties/party-view';

export const ACTIVE_TOURNAMENT_STATUSES = ['REGISTRATION', 'ONGOING'] as const;

export const TOURNAMENT_INCLUDE = {
  participants: {
    include: { user: { select: FRIEND_USER_SELECT } },
    orderBy: { joinedAt: 'asc' },
  },
  invitations: {
    where: { status: 'PENDING' },
    include: { invitee: { select: FRIEND_USER_SELECT } },
    orderBy: { createdAt: 'asc' },
  },
  entries: {
    include: {
      members: {
        include: { user: { select: FRIEND_USER_SELECT } },
        orderBy: { joinedAt: 'asc' },
      },
    },
    orderBy: { seed: 'asc' },
  },
  matches: { orderBy: [{ round: 'asc' }, { slot: 'asc' }] },
} satisfies Prisma.TournamentInclude;

export type TournamentWithDetails = Prisma.TournamentGetPayload<{
  include: typeof TOURNAMENT_INCLUDE;
}>;

export const INCOMING_TOURNAMENT_INVITATION_INCLUDE = {
  tournament: { select: { id: true, name: true, mode: true } },
  inviter: { select: FRIEND_USER_SELECT },
} satisfies Prisma.TournamentInvitationInclude;

type IncomingInvitation = Prisma.TournamentInvitationGetPayload<{
  include: typeof INCOMING_TOURNAMENT_INVITATION_INCLUDE;
}>;

type Player = Prisma.UserGetPayload<{ select: typeof FRIEND_USER_SELECT }>;

type TeamMemberView = {
  user: Player;
  mmr: number;
  locked: boolean;
};

export type TeamView = {
  id: string | null;
  number: number | null;
  name: string;
  seed: number;
  avgMmr: number;
  members: TeamMemberView[];
  openSlots: number;
};

export type BracketMatchView = {
  id: string | null;
  round: number;
  slot: number;
  teamA: TeamView | null;
  teamB: TeamView | null;
  winner: 'A' | 'B' | null;
  matchId: string | null;
};

function registrationTeams(
  tournament: TournamentWithDetails,
  mmrOf: (userId: string) => number,
): TeamView[] {
  const teamSize = MODE_TEAM_SIZE[tournament.mode];

  return Array.from({ length: tournament.maxEntries }, (_, index) => {
    const number = index + 1;
    const members = tournament.participants
      .filter(
        (participant) =>
          participant.role === 'PLAYER' && participant.team === number,
      )
      .map((participant) => ({
        user: participant.user,
        mmr: mmrOf(participant.userId),
        locked: participant.locked,
      }));

    return {
      id: null,
      number,
      name: `Team ${number}`,
      seed: 0,
      avgMmr: averageMmr(members),
      members,
      openSlots: teamSize - members.length,
    };
  });
}

function liveBracket(
  tournament: TournamentWithDetails,
  mmrOf: (userId: string) => number,
) {
  const teams = new Map<string, TeamView>(
    tournament.entries.map((entry) => {
      const members = entry.members.map((member) => ({
        user: member.user,
        mmr: mmrOf(member.userId),
        locked: false,
      }));

      return [
        entry.id,
        {
          id: entry.id,
          number: null,
          name: entry.name,
          seed: entry.seed,
          avgMmr: averageMmr(members),
          members,
          openSlots: 0,
        },
      ];
    }),
  );

  const rounds = new Map<number, BracketMatchView[]>();

  for (const match of tournament.matches) {
    const view: BracketMatchView = {
      id: match.id,
      round: match.round,
      slot: match.slot,
      teamA: match.entryAId ? (teams.get(match.entryAId) ?? null) : null,
      teamB: match.entryBId ? (teams.get(match.entryBId) ?? null) : null,
      winner:
        match.winnerEntryId === null
          ? null
          : match.winnerEntryId === match.entryAId
            ? 'A'
            : 'B',
      matchId: match.matchId,
    };
    rounds.set(match.round, [...(rounds.get(match.round) ?? []), view]);
  }

  const final = tournament.matches.at(-1);
  const champion =
    tournament.status === 'COMPLETED' && final?.winnerEntryId
      ? final.winnerEntryId
      : null;

  return {
    teams: [...teams.values()],
    bracket: [...rounds.keys()]
      .sort((a, b) => a - b)
      .map((round) => rounds.get(round) ?? []),
    championTeamId: champion,
  };
}

export function toTournamentView(
  tournament: TournamentWithDetails,
  mmrOf: (userId: string) => number,
) {
  const started = tournament.entries.length > 0;
  const layout = started
    ? liveBracket(tournament, mmrOf)
    : {
        teams: registrationTeams(tournament, mmrOf),
        bracket: [],
        championTeamId: null,
      };

  return {
    id: tournament.id,
    name: tournament.name,
    mode: tournament.mode,
    format: tournament.format,
    status: tournament.status,
    entryCode: tournament.entryCode,
    creatorId: tournament.creatorId,
    maxEntries: tournament.maxEntries,
    teamSize: MODE_TEAM_SIZE[tournament.mode],
    startAt: tournament.startAt,
    finishedAt: tournament.finishedAt,
    participants: tournament.participants.map((participant) => ({
      user: participant.user,
      role: participant.role satisfies TournamentRole,
      team: participant.team,
      locked: participant.locked,
      mmr: mmrOf(participant.userId),
    })),
    invitations: tournament.invitations.map((invitation) => ({
      id: invitation.id,
      user: invitation.invitee,
      createdAt: invitation.createdAt,
    })),
    ...layout,
  };
}

export function toIncomingTournamentInvitationView(
  invitation: IncomingInvitation,
) {
  return {
    id: invitation.id,
    tournament: invitation.tournament,
    inviter: invitation.inviter,
    createdAt: invitation.createdAt,
  };
}
