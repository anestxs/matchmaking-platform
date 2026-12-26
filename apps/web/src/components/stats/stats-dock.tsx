'use client';

import BarChartIcon from '@/assets/icons/bar-chart.svg';
import { ViewToggleButton } from '@/components/home/view-toggle-button';
import { MatchHistorySection } from '@/components/stats/match-history-section';
import { RatingsSection } from '@/components/stats/ratings-section';
import { useStatsDrawer } from '@/components/stats/stats-drawer-context';
import { Drawer } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';

export function StatsDock({ userId }: { userId: string }) {
  const { open, openStats, closeStats } = useStatsDrawer();

  return (
    <>
      <nav
        aria-label="Stats"
        className="fixed top-20 left-4 z-40 hidden flex-col items-center gap-2 rounded-2xl border border-border bg-surface/90 p-2 shadow-2xl shadow-brand/10 backdrop-blur sm:flex"
      >
        <ViewToggleButton userId={userId} />
        <span aria-hidden className="h-px w-6 bg-border" />
        <IconButton size="md" tone="brand" label="Ratings and match history" onClick={openStats}>
          <BarChartIcon aria-hidden className="size-5" />
        </IconButton>
      </nav>

      <Drawer open={open} side="left" size="lg" title="Stats" onClose={closeStats}>
        <div className="flex flex-col gap-7">
          <RatingsSection userId={userId} />
          <MatchHistorySection userId={userId} viewerId={userId} />
        </div>
      </Drawer>
    </>
  );
}
