import { CreateTournamentForm } from '@/components/tournaments/create-tournament-form';
import { IncomingTournamentInvitations } from '@/components/tournaments/incoming-tournament-invitations';
import { JoinTournamentForm } from '@/components/tournaments/join-tournament-form';

export function TournamentStart({ userId }: { userId: string }) {
  return (
    <div className="flex animate-fade-in flex-col gap-5 motion-reduce:animate-none">
      <div>
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">Tournaments</p>
        <h2 className="text-lg font-semibold tracking-tight">Single elimination</h2>
        <p className="text-sm text-muted">
          Players pick their teams, then the bracket is seeded by average rating. Results do not
          change your rating.
        </p>
      </div>

      <IncomingTournamentInvitations userId={userId} />
      <JoinTournamentForm userId={userId} />

      <div className="border-t border-border pt-5">
        <CreateTournamentForm userId={userId} />
      </div>
    </div>
  );
}
