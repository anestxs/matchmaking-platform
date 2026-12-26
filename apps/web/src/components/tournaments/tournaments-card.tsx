'use client';

import { useCurrentMatch } from '@/components/matchmaking/use-matchmaking';
import { TournamentLobby } from '@/components/tournaments/tournament-lobby';
import { TournamentProgress } from '@/components/tournaments/tournament-progress';
import { TournamentStart } from '@/components/tournaments/tournament-start';
import { useCurrentTournament } from '@/components/tournaments/use-tournaments';
import { AutoHeight } from '@/components/ui/auto-height';
import { Card } from '@/components/ui/card';
import { Loader } from '@/components/ui/loader';
import type { User } from '@/lib/auth-context';

export function TournamentsCard({ user }: { user: User }) {
  const tournament = useCurrentTournament(user.id);
  const match = useCurrentMatch(user.id);

  function content() {
    if (tournament.isPending || match.isPending) {
      return <Loader size={28} label="Loading tournaments" className="justify-center py-6" />;
    }

    const current = tournament.data;

    if (!current) return <TournamentStart userId={user.id} />;

    if (current.status === 'REGISTRATION') {
      return <TournamentLobby key={current.id} userId={user.id} tournament={current} />;
    }

    const tournamentMatch = match.data?.tournamentId === current.id ? match.data : null;

    return (
      <TournamentProgress
        key={current.id}
        user={user}
        tournament={current}
        match={tournamentMatch}
      />
    );
  }

  return (
    <Card className="w-full p-6 text-left">
      <AutoHeight>{content()}</AutoHeight>
    </Card>
  );
}
