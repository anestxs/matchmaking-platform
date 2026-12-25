'use client';

import { SearchRadar } from '@/components/matchmaking/search-radar';
import { useMatchmakingMutations } from '@/components/matchmaking/use-matchmaking';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import { useNow } from '@/components/ui/use-now';
import type { User } from '@/lib/auth-context';
import { formatClock, type QueueStatus } from '@/lib/matchmaking';
import { modeLabel } from '@/lib/party';

type QueueSearchingProps = {
  user: User;
  status: Exclude<QueueStatus, { status: 'idle' }>;
};

export function QueueSearching({ user, status }: QueueSearchingProps) {
  const { leave } = useMatchmakingMutations(user.id);
  const now = useNow();

  const found = status.status === 'found';

  return (
    <div className="flex animate-fade-in flex-wrap items-center gap-6 motion-reduce:animate-none">
      <SearchRadar />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-2">
          <Pill>{modeLabel(status.mode)}</Pill>
          {status.status === 'searching' ? (
            <Pill>
              {status.playerCount} {status.playerCount === 1 ? 'player' : 'players'}
            </Pill>
          ) : null}
        </div>

        <h2 className="mt-3 text-lg font-semibold tracking-tight">
          {found ? 'Match found' : 'Searching for a match'}
        </h2>

        {status.status === 'searching' ? (
          <p className="text-3xl font-semibold tabular-nums">
            <span className="bg-linear-to-r from-brand to-accent bg-clip-text text-transparent">
              {formatClock((now - status.enqueuedAt) / 1000)}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted">Accept the match to start playing.</p>
        )}
      </div>

      {found ? null : (
        <Button
          type="button"
          variant="secondary"
          loading={leave.isPending}
          loadingLabel="Canceling the search"
          onClick={() => leave.mutate()}
        >
          Cancel search
        </Button>
      )}
    </div>
  );
}
