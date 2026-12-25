'use client';

import { MatchHistoryRow } from '@/components/stats/match-history-row';
import { StatsHeading } from '@/components/stats/stats-heading';
import { useMatchHistory } from '@/components/stats/use-stats';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';

type MatchHistorySectionProps = {
  userId: string;
  viewerId: string;
  teamTitle?: string;
};

export function MatchHistorySection({
  userId,
  viewerId,
  teamTitle = 'Your team',
}: MatchHistorySectionProps) {
  const { data, isPending, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useMatchHistory(userId);
  const matches = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section aria-label="Match history">
      <StatsHeading>Match history</StatsHeading>

      {isPending ? (
        <Loader size={28} label="Loading your matches" className="justify-center py-6" />
      ) : matches.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
          {userId === viewerId
            ? 'No matches yet. Find a match to start your history.'
            : 'No finished matches yet.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {matches.map((match) => (
            <MatchHistoryRow
              key={match.id}
              match={match}
              userId={userId}
              viewerId={viewerId}
              teamTitle={teamTitle}
            />
          ))}
        </ul>
      )}

      {hasNextPage ? (
        <div className="mt-4 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={isFetchingNextPage}
            loadingLabel="Loading more matches"
            onClick={() => void fetchNextPage()}
          >
            Show more
          </Button>
        </div>
      ) : null}
    </section>
  );
}
