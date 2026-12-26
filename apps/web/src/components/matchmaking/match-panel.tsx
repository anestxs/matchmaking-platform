'use client';

import { MatchLiveHeading } from '@/components/matchmaking/match-live-heading';
import { MatchVersus } from '@/components/matchmaking/match-versus';
import { Pill } from '@/components/ui/pill';
import type { User } from '@/lib/auth-context';
import type { Match } from '@/lib/matchmaking';
import { modeLabel } from '@/lib/party';

type MatchPanelProps = {
  user: User;
  match: Match;
};

export function MatchPanel({ user, match }: MatchPanelProps) {
  const isCaptain = match.teams.some((team) => team.captainId === user.id);

  return (
    <div className="flex animate-fade-in flex-col gap-5 motion-reduce:animate-none">
      <MatchLiveHeading
        title="Match in progress"
        description={
          isCaptain
            ? 'When the game is over, finish it to record the result.'
            : 'A team captain finishes the game when it is over.'
        }
        aside={<Pill>{modeLabel(match.mode)}</Pill>}
      />
      <MatchVersus user={user} match={match} />
    </div>
  );
}
