'use client';

import { MatchTeamList } from '@/components/matchmaking/match-team-list';
import { useMatchmakingMutations } from '@/components/matchmaking/use-matchmaking';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import type { User } from '@/lib/auth-context';
import { type Match, teamOf } from '@/lib/matchmaking';
import { modeLabel } from '@/lib/party';

type MatchPanelProps = {
  user: User;
  match: Match;
};

export function MatchPanel({ user, match }: MatchPanelProps) {
  const { finish } = useMatchmakingMutations(user.id);

  const yourTeam = teamOf(match, user.id) ?? match.teams[0];
  const opponents = match.teams.find((team) => team.id !== yourTeam.id) ?? match.teams[1];
  const isCaptain = match.teams.some((team) => team.captainId === user.id);

  return (
    <div className="flex animate-fade-in flex-col gap-5 motion-reduce:animate-none">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            Match in progress
          </h2>
          <p className="text-sm text-muted">
            {isCaptain
              ? 'When the game is over, finish it to record the result.'
              : 'A team captain finishes the game when it is over.'}
          </p>
        </div>

        <Pill>{modeLabel(match.mode)}</Pill>
      </div>

      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <MatchTeamList title="Your team" team={yourTeam} userId={user.id} />
        <span className="flex size-10 items-center justify-center justify-self-center rounded-full border border-border bg-background text-sm font-semibold text-muted">
          VS
        </span>
        {opponents ? <MatchTeamList title="Opponents" team={opponents} userId={user.id} /> : null}
      </div>

      {isCaptain ? (
        <div className="flex justify-end">
          <Button
            type="button"
            loading={finish.isPending}
            loadingLabel="Finishing the game"
            onClick={() => finish.mutate(match.id)}
          >
            Finish game
          </Button>
        </div>
      ) : null}
    </div>
  );
}
