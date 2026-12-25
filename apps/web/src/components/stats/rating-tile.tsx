import clsx from 'clsx';
import { modeLabel } from '@/lib/party';
import { type ModeRating, winRate } from '@/lib/ratings';

export function RatingTile({ rating }: { rating: ModeRating }) {
  const played = rating.gamesPlayed > 0;
  const rate = winRate(rating);

  return (
    <li
      className={clsx(
        'grid grid-cols-[2.5rem_4.5rem_1fr] items-center gap-3 rounded-xl border border-border px-4 py-3',
        played ? 'holo' : 'bg-background opacity-60',
      )}
    >
      {played ? (
        <span
          aria-hidden
          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-linear-to-b from-brand to-accent"
        />
      ) : null}
      <span className="text-xs font-medium text-muted">{modeLabel(rating.mode)}</span>
      <span className="text-xl font-semibold tabular-nums">{rating.mmr}</span>
      <span className="flex flex-col gap-1.5 text-right text-xs text-muted tabular-nums">
        {played ? `${rate}% won of ${rating.gamesPlayed}` : 'No games yet'}
        <span aria-hidden className="h-1 overflow-hidden rounded-full bg-border">
          <span
            style={{ width: `${rate}%` }}
            className="block h-full rounded-full bg-linear-to-r from-brand to-accent"
          />
        </span>
      </span>
    </li>
  );
}
