import TrophyIcon from '@/assets/icons/trophy.svg';
import type { Tournament } from '@/lib/tournaments';

export function TournamentChampion({ tournament }: { tournament: Tournament }) {
  const champion = tournament.teams.find((team) => team.id === tournament.championTeamId);

  if (!champion) return null;

  return (
    <div className="holo flex items-center gap-4 rounded-xl border border-brand/60 p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground shadow-lg shadow-brand/25">
        <TrophyIcon aria-hidden className="size-6" />
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{champion.name} won the tournament</p>
        <p className="truncate text-sm text-muted">
          {champion.members.map((member) => member.user.nickname).join(', ')}
        </p>
      </div>
    </div>
  );
}
