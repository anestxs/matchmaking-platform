'use client';

import {
  type DashboardView,
  useDashboardViewContext,
} from '@/components/home/dashboard-view-context';
import { useCurrentMatch, useQueueStatus } from '@/components/matchmaking/use-matchmaking';
import { useCurrentTournament } from '@/components/tournaments/use-tournaments';

type DashboardViewState = {
  view: DashboardView;
  lockReason: string | null;
  toggle: () => void;
};

export function useDashboardView(userId: string): DashboardViewState {
  const { chosen, choose } = useDashboardViewContext();
  const tournament = useCurrentTournament(userId);
  const queue = useQueueStatus(userId);
  const match = useCurrentMatch(userId);

  const inTournament = Boolean(tournament.data) || Boolean(match.data?.tournamentId);
  const inMatchmaking =
    (queue.data !== undefined && queue.data.status !== 'idle') ||
    Boolean(match.data && !match.data.tournamentId);

  if (inTournament) {
    return {
      view: 'tournaments',
      lockReason: 'Leave the tournament to switch to matchmaking',
      toggle: () => undefined,
    };
  }

  if (inMatchmaking) {
    return {
      view: 'matchmaking',
      lockReason: match.data
        ? 'Finish the match to switch to tournaments'
        : 'Stop the search to switch to tournaments',
      toggle: () => undefined,
    };
  }

  return {
    view: chosen,
    lockReason: null,
    toggle: () => choose(chosen === 'matchmaking' ? 'tournaments' : 'matchmaking'),
  };
}
