'use client';

import { MatchmakingEvents } from '@/components/matchmaking/matchmaking-events';
import { useAuth } from '@/lib/auth-context';

export function MatchmakingRealtime() {
  const { user } = useAuth();

  return user ? <MatchmakingEvents key={user.id} user={user} /> : null;
}
