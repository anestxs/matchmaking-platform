'use client';

import { createContext, type ReactNode, use, useMemo, useState } from 'react';

export type DashboardView = 'matchmaking' | 'tournaments';

type DashboardViewContextValue = {
  chosen: DashboardView;
  choose: (view: DashboardView) => void;
};

const DashboardViewContext = createContext<DashboardViewContextValue | null>(null);

export function DashboardViewProvider({ children }: { children: ReactNode }) {
  const [chosen, choose] = useState<DashboardView>('matchmaking');

  const value = useMemo(() => ({ chosen, choose }), [chosen]);

  return <DashboardViewContext value={value}>{children}</DashboardViewContext>;
}

export function useDashboardViewContext(): DashboardViewContextValue {
  const context = use(DashboardViewContext);

  if (!context) {
    throw new Error('useDashboardViewContext must be used inside <DashboardViewProvider>.');
  }

  return context;
}
