'use client';

import { toast } from 'sonner';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { Button } from '@/components/ui/button';
import { bracketBlocker, type Tournament } from '@/lib/tournaments';

type TournamentLobbyActionsProps = {
  userId: string;
  tournament: Tournament;
};

export function TournamentLobbyActions({ userId, tournament }: TournamentLobbyActionsProps) {
  const { start, cancel, leave } = useTournamentMutations(userId);

  if (tournament.creatorId !== userId) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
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
        <p className="text-sm text-muted">The creator builds the bracket.</p>
      </div>
    );
  }

  const blocker = bracketBlocker(tournament);
  const pending = tournament.invitations.length;

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-5">
      <p className="text-sm text-muted">
        {blocker ??
          (pending > 0
            ? 'Pending invitations are cancelled once the bracket is built.'
            : 'Teams are seeded by average rating. The bracket cannot be changed later.')}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button
          type="button"
          variant="secondary"
          loading={cancel.isPending}
          loadingLabel="Cancelling the tournament"
          onClick={() =>
            cancel.mutate(tournament.id, {
              onSuccess: () => toast.success(`${tournament.name} was cancelled.`),
            })
          }
        >
          Cancel tournament
        </Button>
        <Button
          type="button"
          disabled={blocker !== null}
          loading={start.isPending}
          loadingLabel="Building the bracket"
          onClick={() => start.mutate(tournament.id)}
        >
          Create bracket
        </Button>
      </div>
    </div>
  );
}
