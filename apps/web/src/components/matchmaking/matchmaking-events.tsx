'use client';

import { toast } from 'sonner';
import { ReadyCheckDialog } from '@/components/matchmaking/ready-check-dialog';
import { useQueueStatus, useRefreshMatchmaking } from '@/components/matchmaking/use-matchmaking';
import { useRefreshStats } from '@/components/stats/use-stats';
import type { User } from '@/lib/auth-context';
import {
  fetchMatch,
  type MatchCancelled,
  type MatchFinished,
  type MatchStarted,
  outcomeFor,
  type QueueStopped,
} from '@/lib/matchmaking';
import { RealtimeEvent } from '@/lib/realtime';
import { useRealtimeEvent } from '@/lib/realtime-provider';

const STOP_MESSAGES: Record<QueueStopped['reason'], string> = {
  'party-changed': 'Search stopped because your party changed.',
  'player-unavailable': 'Search stopped because a player is no longer available.',
};

export function MatchmakingEvents({ user }: { user: User }) {
  const { data: status } = useQueueStatus(user.id);
  const refresh = useRefreshMatchmaking(user.id);
  const refreshStats = useRefreshStats(user.id);

  useRealtimeEvent('connect', refresh);
  useRealtimeEvent(RealtimeEvent.QueueChanged, refresh);
  useRealtimeEvent(RealtimeEvent.MatchFound, refresh);
  useRealtimeEvent(RealtimeEvent.MatchReadyProgress, refresh);

  useRealtimeEvent<MatchStarted>(RealtimeEvent.MatchStarted, ({ tournamentId }) => {
    void refresh();
    toast.success(
      tournamentId
        ? 'Your tournament match has started.'
        : 'Everyone accepted. The match has started.',
    );
  });

  useRealtimeEvent<QueueStopped>(RealtimeEvent.QueueStopped, ({ reason }) => {
    toast(STOP_MESSAGES[reason]);
  });

  useRealtimeEvent<MatchCancelled>(RealtimeEvent.MatchCancelled, ({ requeued }) => {
    void refresh();
    toast(
      requeued
        ? 'Not everyone accepted the match. You are back in the queue.'
        : 'The match was not accepted, so the search stopped.',
    );
  });

  useRealtimeEvent<MatchFinished>(RealtimeEvent.MatchFinished, async ({ matchId }) => {
    void refresh();
    void refreshStats();

    const match = await fetchMatch(matchId).catch(() => null);
    const outcome = match && outcomeFor(match, user.id);

    if (!outcome) return;

    const rating =
      outcome.mmrAfter === null ? '' : ` Rating ${outcome.mmrBefore} → ${outcome.mmrAfter}.`;

    if (outcome.won) {
      toast.success(`You won the match.${rating}`);
    } else {
      toast(`You lost the match.${rating}`);
    }
  });

  return status?.status === 'found' ? (
    <ReadyCheckDialog key={status.readyCheckId} user={user} status={status} />
  ) : null;
}
