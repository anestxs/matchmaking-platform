'use client';

import { MatchTeamList } from '@/components/matchmaking/match-team-list';
import { useMatchmakingMutations } from '@/components/matchmaking/use-matchmaking';
import { Button } from '@/components/ui/button';
import type { User } from '@/lib/auth-context';
import { type Match, type MatchTeam, teamOf } from '@/lib/matchmaking';

type MatchVersusProps = {
  user: User;
  match: Match;
  teamNames?: ReadonlyMap<string, string>;
  canFinish?: boolean;
};

export function MatchVersus({ user, match, teamNames, canFinish = false }: MatchVersusProps) {
  const { finish } = useMatchmakingMutations(user.id);

  const yourTeam = teamOf(match, user.id);
  const first = yourTeam ?? match.teams[0];
  const second = match.teams.find((team) => team.id !== first.id) ?? match.teams[1];
  const finishable = canFinish || match.teams.some((team) => team.captainId === user.id);
  const titleOf = (team: MatchTeam, fallback: string) => teamNames?.get(team.id) ?? fallback;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <MatchTeamList
          title={yourTeam ? 'Your team' : titleOf(first, 'Team A')}
          team={first}
          userId={user.id}
        />
        <span className="flex size-10 items-center justify-center justify-self-center rounded-full border border-border bg-background text-sm font-semibold text-muted">
          VS
        </span>
        {second ? (
          <MatchTeamList
            title={yourTeam ? 'Opponents' : titleOf(second, 'Team B')}
            team={second}
            userId={user.id}
          />
        ) : null}
      </div>

      {finishable ? (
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
