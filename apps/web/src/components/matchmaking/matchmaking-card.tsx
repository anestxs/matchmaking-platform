'use client';

import { MatchPanel } from '@/components/matchmaking/match-panel';
import { QueueSearching } from '@/components/matchmaking/queue-searching';
import { QueueStart } from '@/components/matchmaking/queue-start';
import { useCurrentMatch, useQueueStatus } from '@/components/matchmaking/use-matchmaking';
import { PartyDetails } from '@/components/party/party-details';
import { useParty } from '@/components/party/use-party';
import { AutoHeight } from '@/components/ui/auto-height';
import { Card } from '@/components/ui/card';
import { Loader } from '@/components/ui/loader';
import type { User } from '@/lib/auth-context';

export function MatchmakingCard({ user }: { user: User }) {
  const match = useCurrentMatch(user.id);
  const queue = useQueueStatus(user.id);
  const party = useParty(user.id);

  function content() {
    if (match.isPending || queue.isPending || party.isPending) {
      return <Loader size={28} label="Loading matchmaking" className="justify-center py-6" />;
    }

    if (match.data) {
      return <MatchPanel key={match.data.id} user={user} match={match.data} />;
    }

    if (queue.data && queue.data.status !== 'idle') {
      const current = party.data?.party;

      return (
        <>
          <QueueSearching key={queue.data.status} user={user} status={queue.data} />
          {current ? (
            <div className="mt-6 border-t border-border pt-5">
              <PartyDetails key={current.id} user={user} party={current} />
            </div>
          ) : null}
        </>
      );
    }

    return <QueueStart user={user} party={party.data?.party ?? null} />;
  }

  return (
    <Card className="w-full p-6 text-left">
      <AutoHeight>{content()}</AutoHeight>
    </Card>
  );
}
