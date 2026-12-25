'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/error-message';
import {
  acceptMatch,
  currentMatchQueryKey,
  declineMatch,
  fetchCurrentMatch,
  fetchQueueStatus,
  finishMatch,
  joinQueue,
  leaveQueue,
  queueQueryKey,
} from '@/lib/matchmaking';

export function useQueueStatus(userId: string) {
  return useQuery({ queryKey: queueQueryKey(userId), queryFn: fetchQueueStatus });
}

export function useCurrentMatch(userId: string) {
  return useQuery({ queryKey: currentMatchQueryKey(userId), queryFn: fetchCurrentMatch });
}

export function useRefreshMatchmaking(userId: string) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queueQueryKey(userId) }),
      queryClient.invalidateQueries({ queryKey: currentMatchQueryKey(userId) }),
    ]);
}

export function useMatchmakingMutations(userId: string) {
  const refresh = useRefreshMatchmaking(userId);
  const onError = (cause: unknown) => toast.error(errorMessage(cause));
  const options = { onError, onSettled: refresh };

  return {
    join: useMutation({ mutationFn: joinQueue, ...options }),
    leave: useMutation({ mutationFn: leaveQueue, ...options }),
    accept: useMutation({ mutationFn: acceptMatch, ...options }),
    decline: useMutation({ mutationFn: declineMatch, ...options }),
    finish: useMutation({ mutationFn: finishMatch, ...options }),
  };
}
