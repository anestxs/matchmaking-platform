'use client';

import { createContext, type ReactNode, use, useState } from 'react';
import { PlayerProfileModal } from '@/components/profile/player-profile-modal';

type OpenPlayerProfile = (userId: string) => void;

const PlayerProfileContext = createContext<OpenPlayerProfile | null>(null);

export function PlayerProfileProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ userId: string | null; open: boolean }>({
    userId: null,
    open: false,
  });

  return (
    <PlayerProfileContext value={(userId) => setState({ userId, open: true })}>
      {children}
      <PlayerProfileModal
        userId={state.userId}
        open={state.open}
        onClose={() => setState((current) => ({ ...current, open: false }))}
      />
    </PlayerProfileContext>
  );
}

export function useOpenPlayerProfile(): OpenPlayerProfile | null {
  return use(PlayerProfileContext);
}
