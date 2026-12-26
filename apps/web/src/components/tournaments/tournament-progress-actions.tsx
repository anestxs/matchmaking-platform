'use client';

import { toast } from 'sonner';
import { useDashboardViewContext } from '@/components/home/dashboard-view-context';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { Button } from '@/components/ui/button';
import { isStillPlaying, type Tournament } from '@/lib/tournaments';

type TournamentProgressActionsProps = {
  userId: string;
  tournament: Tournament;
};

export function TournamentProgressActions({ userId, tournament }: TournamentProgressActionsProps) {
  const { leave, dismiss } = useTournamentMutations(userId);
  const { choose } = useDashboardViewContext();

  if (tournament.status === 'COMPLETED') {
    return (
      <div className="flex justify-end border-t border-border pt-5">
        <Button
          type="button"
          loading={dismiss.isPending}
          loadingLabel="Closing the tournament"
          onClick={() => dismiss.mutate(tournament.id, { onSuccess: () => choose('matchmaking') })}
        >
          Back to matchmaking
        </Button>
      </div>
    );
  }

  if (isStillPlaying(tournament, userId)) {
    return (
      <p className="border-t border-border pt-5 text-sm text-muted">
        Your team is still in the bracket. A captain finishes each game when it is over.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
      <p className="text-sm text-muted">You are watching. You can leave at any time.</p>
      <Button
        type="button"
        variant="secondary"
        loading={leave.isPending}
        loadingLabel="Leaving the tournament"
        onClick={() =>
          leave.mutate(tournament.id, {
            onSuccess: () => toast.success(`You left ${tournament.name}.`),
          })
        }
      >
        Leave tournament
      </Button>
    </div>
  );
}
