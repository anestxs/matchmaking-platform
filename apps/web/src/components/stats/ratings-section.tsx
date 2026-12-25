'use client';

import { RatingTile } from '@/components/stats/rating-tile';
import { StatsHeading } from '@/components/stats/stats-heading';
import { useMyRatings } from '@/components/stats/use-stats';
import { Loader } from '@/components/ui/loader';

export function RatingsSection({ userId }: { userId: string }) {
  const { data, isPending } = useMyRatings(userId);

  return (
    <section aria-label="Your ratings">
      <StatsHeading>Your ratings</StatsHeading>

      {isPending ? (
        <Loader size={28} label="Loading your ratings" className="justify-center py-6" />
      ) : (
        <ul className="flex flex-col gap-2">
          {data?.map((rating) => (
            <RatingTile key={rating.mode} rating={rating} />
          ))}
        </ul>
      )}
    </section>
  );
}
