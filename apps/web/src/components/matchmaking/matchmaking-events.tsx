'use client';

import { toast } from 'sonner';
import { ReadyCheckDialog } from '@/components/matchmaking/ready-check-dialog';
import { useQueueStatus, useRefreshMatchmaking } from '@/components/matchmaking/use-matchmaking';
import type { User } from '@/lib/auth-context';
import {
  fetchMatch,
  type MatchCancelled,
  type MatchFinished,
  type QueueStopped,
  teamOf,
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

  useRealtimeEvent('connect', refresh);
  useRealtimeEvent(RealtimeEvent.QueueChanged, refresh);
  useRealtimeEvent(RealtimeEvent.MatchFound, refresh);
  useRealtimeEvent(RealtimeEvent.MatchReadyProgress, refresh);

  useRealtimeEvent(RealtimeEvent.MatchStarted, () => {
    void refresh();
    toast.success('Everyone accepted. The match has started.');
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

    const match = await fetchMatch(matchId).catch(() => null);
    const team = match && teamOf(match, user.id);
    const you = team?.members.find((member) => member.user?.id === user.id);

    if (!match || !team || !you) return;

    const rating = you.mmrAfter === null ? '' : ` Rating ${you.mmrBefore} → ${you.mmrAfter}.`;

    if (team.id === match.winnerTeamId) {
      toast.success(`You won the match.${rating}`);
    } else {
      toast(`You lost the match.${rating}`);
    }
  });

  return status?.status === 'found' ? (
    <ReadyCheckDialog key={status.readyCheckId} user={user} status={status} />
  ) : null;
}
