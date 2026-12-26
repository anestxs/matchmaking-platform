import clsx from 'clsx';
import CheckIcon from '@/assets/icons/check.svg';
import type { TournamentTeam } from '@/lib/tournaments';

type BracketTeamRowProps = {
  team: TournamentTeam | null;
  emptyLabel: string;
  won: boolean;
  lost: boolean;
  yours: boolean;
};

export function BracketTeamRow({ team, emptyLabel, won, lost, yours }: BracketTeamRowProps) {
  if (!team) {
    return <div className="flex h-9 items-center px-3 text-sm text-muted italic">{emptyLabel}</div>;
  }

  return (
    <div
      title={team.members.map((member) => member.user.nickname).join(', ')}
      className={clsx(
        'flex h-9 items-center gap-2 px-3 text-sm transition-opacity',
        lost && 'opacity-45',
        yours && 'text-brand',
      )}
    >
      <span className="w-4 shrink-0 text-xs text-muted tabular-nums">{team.seed}</span>
      <span className={clsx('min-w-0 flex-1 truncate', won ? 'font-semibold' : 'font-medium')}>
        {team.name}
      </span>
      {won ? (
        <CheckIcon aria-label="Winner" className="size-4 shrink-0 text-success" />
      ) : (
        <span className="text-xs text-muted tabular-nums">{team.avgMmr}</span>
      )}
    </div>
  );
}
