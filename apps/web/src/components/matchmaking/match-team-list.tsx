import { FriendRow } from '@/components/friends/friend-row';
import type { MatchTeam } from '@/lib/matchmaking';

type MatchTeamListProps = {
  title: string;
  team: MatchTeam;
  userId: string;
};

export function MatchTeamList({ title, team, userId }: MatchTeamListProps) {
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-sm text-muted">
          Avg <span className="font-semibold text-foreground tabular-nums">{team.avgMmr}</span>
        </span>
      </div>

      <ul className="mt-3 flex flex-col">
        {team.members.map(({ user, mmrBefore }) => {
          if (!user) return null;

          const detail = [
            user.id === team.captainId ? 'Captain' : null,
            user.id === userId ? 'You' : null,
          ]
            .filter(Boolean)
            .join(', ');

          return (
            <FriendRow key={user.id} user={user} detail={detail || undefined}>
              <span className="text-sm font-semibold tabular-nums">{mmrBefore}</span>
            </FriendRow>
          );
        })}
      </ul>
    </div>
  );
}
