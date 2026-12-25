'use client';

import { type ReactNode, useEffect, useEffectEvent } from 'react';
import { refreshSession } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { getSocket, UNAUTHORIZED } from '@/lib/realtime';

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;

    const socket = getSocket();
    let retriedAuth = false;

    async function onConnectError(error: Error) {
      if (error.message !== UNAUTHORIZED || retriedAuth) return;

      retriedAuth = true;
      if (await refreshSession()) {
        socket.connect();
      }
    }

    function onConnect() {
      retriedAuth = false;
    }

    socket.on('connect', onConnect);
    socket.on('connect_error', onConnectError);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
    };
  }, [userId]);

  return children;
}

export function useRealtimeEvent<T>(event: string, handler: (payload: T) => void) {
  const onEvent = useEffectEvent(handler);

  useEffect(() => {
    const socket = getSocket();
    const listener = (payload: T) => onEvent(payload);

    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [event]);
}
