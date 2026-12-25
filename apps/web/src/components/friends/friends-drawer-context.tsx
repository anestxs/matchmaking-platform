'use client';

import { createContext, type ReactNode, use, useMemo, useState } from 'react';

export type FriendsDrawerIntent = 'browse' | 'add';

type FriendsDrawerContextValue = {
  intent: FriendsDrawerIntent | null;
  openDrawer: (intent: FriendsDrawerIntent) => void;
  closeDrawer: () => void;
};

const FriendsDrawerContext = createContext<FriendsDrawerContextValue | null>(null);

export function FriendsDrawerProvider({ children }: { children: ReactNode }) {
  const [intent, setIntent] = useState<FriendsDrawerIntent | null>(null);

  const value = useMemo(
    () => ({ intent, openDrawer: setIntent, closeDrawer: () => setIntent(null) }),
    [intent],
  );

  return <FriendsDrawerContext value={value}>{children}</FriendsDrawerContext>;
}

export function useFriendsDrawer(): FriendsDrawerContextValue {
  const context = use(FriendsDrawerContext);

  if (!context) {
    throw new Error('useFriendsDrawer must be used inside <FriendsDrawerProvider>.');
  }

  return context;
}
