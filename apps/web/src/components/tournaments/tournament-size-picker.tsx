'use client';

import clsx from 'clsx';
import { TOURNAMENT_SIZES } from '@/lib/tournaments';

type TournamentSizePickerProps = {
  value: number;
  onChange: (size: number) => void;
};

export function TournamentSizePicker({ value, onChange }: TournamentSizePickerProps) {
  const selectedIndex = TOURNAMENT_SIZES.findIndex((size) => size === value);

  return (
    <div
      role="radiogroup"
      aria-label="Number of teams"
      className="relative inline-flex rounded-xl border border-border bg-background p-1"
    >
      <span
        aria-hidden
        style={{ translate: `${selectedIndex * 100}% 0` }}
        className="absolute inset-y-1 left-1 w-12 rounded-lg bg-brand shadow-md shadow-brand/25 transition-[translate] duration-300 ease-out motion-reduce:transition-none"
      />

      {TOURNAMENT_SIZES.map((size) => {
        const selected = size === value;

        return (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${size} teams`}
            onClick={() => !selected && onChange(size)}
            className={clsx(
              'relative h-8 w-12 cursor-pointer rounded-lg text-sm font-medium tabular-nums transition-colors duration-300',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              selected ? 'text-brand-foreground' : 'text-muted hover:text-foreground',
            )}
          >
            {size}
          </button>
        );
      })}
    </div>
  );
}
