'use client';

import { TournamentEvents } from '@/components/tournaments/tournament-events';
import { useAuth } from '@/lib/auth-context';

export function TournamentRealtime() {
  const { user } = useAuth();

  return user ? <TournamentEvents key={user.id} user={user} /> : null;
}
