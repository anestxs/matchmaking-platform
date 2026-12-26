'use client';

import { useQuery } from '@tanstack/react-query';
import { ProfileFriendButton } from '@/components/profile/profile-friend-button';
import { MatchHistorySection } from '@/components/stats/match-history-section';
import { RatingTile } from '@/components/stats/rating-tile';
import { StatsHeading } from '@/components/stats/stats-heading';
import { Avatar } from '@/components/ui/avatar';
import { Loader } from '@/components/ui/loader';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/lib/auth-context';
import { fetchPlayerProfile, playerProfileQueryKey } from '@/lib/profile';

const JOINED_FORMAT = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' });

type PlayerProfileModalProps = {
  userId: string | null;
  open: boolean;
  onClose: () => void;
};

export function PlayerProfileModal({ userId, open, onClose }: PlayerProfileModalProps) {
  const { user: viewer } = useAuth();
  const { data, isPending, isError } = useQuery({
    queryKey: playerProfileQueryKey(userId ?? ''),
    queryFn: () => fetchPlayerProfile(userId ?? ''),
    enabled: userId !== null,
  });

  function content() {
    if (isError) {
      return <p className="py-6 text-center text-sm text-muted">This profile is not available.</p>;
    }

    if (isPending || !data) {
      return <Loader size={28} label="Loading the profile" className="justify-center py-6" />;
    }

    const { user, ratings } = data;
    const games = ratings.reduce((total, rating) => total + rating.gamesPlayed, 0);
    const wins = ratings.reduce((total, rating) => total + rating.wins, 0);

    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-2xl font-semibold tracking-tight">
              <span className="bg-linear-to-r from-brand to-accent bg-clip-text text-transparent">
                {user.nickname}
              </span>
              <span className="text-muted">#{user.tag}</span>
            </p>
            <p className="text-sm text-muted tabular-nums">
              Joined {JOINED_FORMAT.format(new Date(user.createdAt))}
              {games > 0
                ? ` · ${games} ${games === 1 ? 'game' : 'games'}, ${wins} won`
                : ' · No games yet'}
            </p>
          </div>
          {viewer ? <ProfileFriendButton viewerId={viewer.id} user={user} /> : null}
        </div>

        <section aria-label="Ratings">
          <StatsHeading>Ratings</StatsHeading>
          <ul className="flex flex-col gap-2">
            {ratings.map((rating) => (
              <RatingTile key={rating.mode} rating={rating} />
            ))}
          </ul>
        </section>

        {viewer ? (
          <MatchHistorySection
            userId={user.id}
            viewerId={viewer.id}
            teamTitle={user.id === viewer.id ? 'Your team' : `${user.nickname}'s team`}
          />
        ) : null}
      </div>
    );
  }

  return (
    <Modal open={open} title="Player profile" closable onClose={onClose}>
      {content()}
    </Modal>
  );
}
