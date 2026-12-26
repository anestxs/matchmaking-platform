'use client';

import { useQuery } from '@tanstack/react-query';
import { MatchVersus } from '@/components/matchmaking/match-versus';
import type { User } from '@/lib/auth-context';
import { fetchMatch, matchQueryKey } from '@/lib/matchmaking';
import type { BracketMatch } from '@/lib/tournaments';

type TournamentLiveMatchProps = {
  user: User;
  node: BracketMatch & { matchId: string };
};

export function TournamentLiveMatch({ user, node }: TournamentLiveMatchProps) {
  const { data: match } = useQuery({
    queryKey: matchQueryKey(node.matchId),
    queryFn: () => fetchMatch(node.matchId),
  });

  if (!match || match.status !== 'ONGOING') return null;

  const teamNames = new Map<string, string>();
  for (const team of match.teams) {
    const userIds = new Set(team.members.map((member) => member.user?.id));
    const entry = [node.teamA, node.teamB].find((candidate) =>
      candidate?.members.some((member) => userIds.has(member.user.id)),
    );
    if (entry) teamNames.set(team.id, entry.name);
  }

  return <MatchVersus user={user} match={match} teamNames={teamNames} canFinish />;
}
