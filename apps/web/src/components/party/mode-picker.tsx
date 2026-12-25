'use client';

import clsx from 'clsx';
import { type Mode, type MODES, PARTY_MODES } from '@/lib/party';

type ModePickerProps = {
  value: Mode;
  modes?: typeof MODES;
  memberCount: number;
  disabled?: boolean;
  onChange: (mode: Mode) => void;
};

export function ModePicker({
  value,
  modes = PARTY_MODES,
  memberCount,
  disabled = false,
  onChange,
}: ModePickerProps) {
  const selectedIndex = modes.findIndex((mode) => mode.value === value);

  return (
    <div
      role="radiogroup"
      aria-label="Game mode"
      className="relative inline-flex rounded-xl border border-border bg-background p-1"
    >
      <span
        aria-hidden
        style={{ translate: `${selectedIndex * 100}% 0` }}
        className="absolute inset-y-1 left-1 w-12 rounded-lg bg-brand shadow-md shadow-brand/25 transition-[translate] duration-300 ease-out motion-reduce:transition-none"
      />

      {modes.map((mode) => {
        const selected = mode.value === value;
        const tooSmall = mode.size < memberCount;

        return (
          <button
            key={mode.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled || tooSmall}
            title={tooSmall ? 'Too many players for this mode' : undefined}
            onClick={() => !selected && onChange(mode.value)}
            className={clsx(
              'relative h-8 w-12 cursor-pointer rounded-lg text-sm font-medium tabular-nums transition-colors duration-300',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              'disabled:cursor-not-allowed',
              selected
                ? 'text-brand-foreground'
                : 'text-muted not-disabled:hover:text-foreground disabled:opacity-40',
            )}
          >
            {mode.label}
          </button>
        );
      })}
    </div>
  );
}
