'use client';

import { createContext, type ReactNode, use, useMemo, useState } from 'react';

type StatsDrawerContextValue = {
  open: boolean;
  openStats: () => void;
  closeStats: () => void;
};

const StatsDrawerContext = createContext<StatsDrawerContextValue | null>(null);

export function StatsDrawerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const value = useMemo(
    () => ({ open, openStats: () => setOpen(true), closeStats: () => setOpen(false) }),
    [open],
  );

  return <StatsDrawerContext value={value}>{children}</StatsDrawerContext>;
}

export function useStatsDrawer(): StatsDrawerContextValue {
  const context = use(StatsDrawerContext);

  if (!context) {
    throw new Error('useStatsDrawer must be used inside <StatsDrawerProvider>.');
  }

  return context;
}
