'use client';

import { MatchPanel } from '@/components/matchmaking/match-panel';
import { TeamCard } from '@/components/tournaments/team-card';
import { TournamentBracket } from '@/components/tournaments/tournament-bracket';
import { TournamentChampion } from '@/components/tournaments/tournament-champion';
import { TournamentHeader } from '@/components/tournaments/tournament-header';
import { TournamentLiveMatches } from '@/components/tournaments/tournament-live-matches';
import { TournamentProgressActions } from '@/components/tournaments/tournament-progress-actions';
import { TournamentSpectators } from '@/components/tournaments/tournament-spectators';
import type { User } from '@/lib/auth-context';
import type { Match } from '@/lib/matchmaking';
import type { Tournament } from '@/lib/tournaments';

type TournamentProgressProps = {
  user: User;
  tournament: Tournament;
  match: Match | null;
};

export function TournamentProgress({ user, tournament, match }: TournamentProgressProps) {
  const organizing = tournament.creatorId === user.id && tournament.status === 'ONGOING';

  return (
    <div className="flex animate-fade-in flex-col gap-6 motion-reduce:animate-none">
      <TournamentHeader tournament={tournament} />

      {organizing ? (
        <div className="border-y border-border py-5 empty:hidden">
          <TournamentLiveMatches user={user} tournament={tournament} />
        </div>
      ) : match ? (
        <div className="border-y border-border py-5">
          <MatchPanel key={match.id} user={user} match={match} />
        </div>
      ) : null}

      <TournamentChampion tournament={tournament} />
      <TournamentBracket tournament={tournament} userId={user.id} />

      <div className="grid gap-3 sm:grid-cols-2">
        {[...tournament.teams]
          .sort((a, b) => a.seed - b.seed)
          .map((team) => (
            <TeamCard key={team.id} viewerId={user.id} tournament={tournament} team={team} />
          ))}
      </div>

      <TournamentSpectators viewerId={user.id} tournament={tournament} />
      <TournamentProgressActions userId={user.id} tournament={tournament} />
    </div>
  );
}
