'use client';

import SwordsIcon from '@/assets/icons/swords.svg';
import TrophyIcon from '@/assets/icons/trophy.svg';
import { useDashboardView } from '@/components/home/use-dashboard-view';
import { MenuRow } from '@/components/shell/menu-row';

type ViewToggleMenuRowProps = {
  userId: string;
  onToggle: (toggle: () => void) => void;
};

export function ViewToggleMenuRow({ userId, onToggle }: ViewToggleMenuRowProps) {
  const { view, lockReason, toggle } = useDashboardView(userId);

  if (lockReason) return null;

  return view === 'matchmaking' ? (
    <MenuRow icon={TrophyIcon} label="Tournaments" onClick={() => onToggle(toggle)} />
  ) : (
    <MenuRow icon={SwordsIcon} label="Matchmaking" onClick={() => onToggle(toggle)} />
  );
}
