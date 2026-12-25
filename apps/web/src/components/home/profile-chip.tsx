'use client';

import { useMyRatings } from '@/components/stats/use-stats';
import { Avatar } from '@/components/ui/avatar';
import type { User } from '@/lib/auth-context';
import { modeLabel } from '@/lib/party';
import { mainRating } from '@/lib/ratings';

export function ProfileChip({ user }: { user: User }) {
  const { data } = useMyRatings(user.id);
  const rating = data ? mainRating(data) : null;

  return (
    <div className="fixed top-4 left-17.5 z-50 flex h-10.5 max-w-[calc(100%-8.5rem)] sm:max-w-[calc(100%-13rem)] items-center gap-2.5 rounded-full border border-border bg-surface/90 py-1 pr-3 pl-1 shadow-2xl shadow-brand/10 backdrop-blur">
      <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} size="xs" />

      <p className="min-w-0 truncate text-sm font-semibold">
        <span className="bg-linear-to-r from-brand to-accent bg-clip-text text-transparent">
          {user.nickname}
        </span>
        <span className="text-muted">#{user.tag}</span>
      </p>

      {rating ? (
        <span
          title={`Your rating in ${modeLabel(rating.mode)}, the mode you play most`}
          className="hidden shrink-0 rounded-full border border-brand/40 px-2 py-0.5 text-xs font-semibold text-brand tabular-nums sm:inline"
        >
          {rating.mmr} in {modeLabel(rating.mode)}
        </span>
      ) : null}
    </div>
  );
}
