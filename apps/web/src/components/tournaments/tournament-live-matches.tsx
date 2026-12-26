'use client';

import { MatchLiveHeading } from '@/components/matchmaking/match-live-heading';
import { TournamentLiveMatch } from '@/components/tournaments/tournament-live-match';
import type { User } from '@/lib/auth-context';
import type { BracketMatch, Tournament } from '@/lib/tournaments';

type TournamentLiveMatchesProps = {
  user: User;
  tournament: Tournament;
};

export function TournamentLiveMatches({ user, tournament }: TournamentLiveMatchesProps) {
  const live = tournament.bracket
    .flat()
    .filter(
      (node): node is BracketMatch & { matchId: string } =>
        node.matchId !== null && node.winner === null,
    );

  if (live.length === 0) return null;

  return (
    <section className="flex animate-fade-in flex-col gap-5 motion-reduce:animate-none">
      <MatchLiveHeading
        title={live.length === 1 ? 'Match in progress' : 'Matches in progress'}
        description="When a game is over, finish it to record the result."
      />
      <ul className="flex flex-col divide-y divide-border">
        {live.map((node) => (
          <li key={node.matchId} className="py-5 first:pt-0 last:pb-0">
            <TournamentLiveMatch user={user} node={node} />
          </li>
        ))}
      </ul>
    </section>
  );
}
