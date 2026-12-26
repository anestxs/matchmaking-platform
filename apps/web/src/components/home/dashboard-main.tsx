'use client';

import { useDashboardView } from '@/components/home/use-dashboard-view';
import { MatchmakingCard } from '@/components/matchmaking/matchmaking-card';
import { TournamentsCard } from '@/components/tournaments/tournaments-card';
import type { User } from '@/lib/auth-context';

export function DashboardMain({ user }: { user: User }) {
  const { view } = useDashboardView(user.id);

  return view === 'tournaments' ? (
    <TournamentsCard key="tournaments" user={user} />
  ) : (
    <MatchmakingCard key="matchmaking" user={user} />
  );
}
