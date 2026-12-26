'use client';

import LockIcon from '@/assets/icons/lock.svg';
import SwordsIcon from '@/assets/icons/swords.svg';
import TrophyIcon from '@/assets/icons/trophy.svg';
import { useDashboardView } from '@/components/home/use-dashboard-view';
import { IconButton } from '@/components/ui/icon-button';

export function ViewToggleButton({ userId }: { userId: string }) {
  const { view, lockReason, toggle } = useDashboardView(userId);

  const Icon = view === 'matchmaking' ? TrophyIcon : SwordsIcon;
  const label = view === 'matchmaking' ? 'Switch to tournaments' : 'Switch to matchmaking';

  return (
    <IconButton
      size="md"
      tone="brand"
      label={lockReason ?? label}
      disabled={lockReason !== null}
      onClick={toggle}
    >
      <Icon aria-hidden className="size-5" />
      {lockReason ? (
        <span
          aria-hidden
          className="absolute -right-1 -bottom-1 flex size-4.5 items-center justify-center rounded-full border border-border bg-background text-muted"
        >
          <LockIcon className="size-3" />
        </span>
      ) : null}
    </IconButton>
  );
}
