import clsx from 'clsx';
import { BracketTeamRow } from '@/components/tournaments/bracket-team-row';
import type { BracketMatch } from '@/lib/tournaments';

type BracketMatchCardProps = {
  match: BracketMatch;
  yourTeamId: string | null;
};

export function BracketMatchCard({ match, yourTeamId }: BracketMatchCardProps) {
  const { teamA, teamB, winner } = match;
  const bye = match.round === 1 && (teamA === null) !== (teamB === null);
  const live = match.matchId !== null && winner === null;
  const yours = yourTeamId !== null && (teamA?.id === yourTeamId || teamB?.id === yourTeamId);

  return (
    <div
      className={clsx(
        'divide-y divide-border overflow-hidden rounded-xl border bg-background',
        live && yours ? 'border-brand shadow-lg shadow-brand/15' : 'border-border',
      )}
    >
      <BracketTeamRow
        team={teamA}
        emptyLabel={bye ? 'Bye' : 'To be decided'}
        won={winner === 'A' || (bye && teamA !== null)}
        lost={winner === 'B'}
        yours={teamA !== null && teamA.id === yourTeamId}
      />
      <BracketTeamRow
        team={teamB}
        emptyLabel={bye ? 'Bye' : 'To be decided'}
        won={winner === 'B' || (bye && teamB !== null)}
        lost={winner === 'A'}
        yours={teamB !== null && teamB.id === yourTeamId}
      />
    </div>
  );
}
