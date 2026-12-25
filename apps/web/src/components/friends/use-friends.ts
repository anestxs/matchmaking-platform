'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/error-message';
import {
  acceptFriendRequest,
  fetchFriends,
  friendsQueryKey,
  removeFriendship,
  sendFriendRequest,
} from '@/lib/friends';

const REFRESH_INTERVAL_MS = 30_000;

export function useFriends(userId: string) {
  return useQuery({
    queryKey: friendsQueryKey(userId),
    queryFn: fetchFriends,
    refetchInterval: REFRESH_INTERVAL_MS,
  });
}

export function useFriendMutations(userId: string) {
  const queryClient = useQueryClient();
  const onSettled = () => queryClient.invalidateQueries({ queryKey: friendsQueryKey(userId) });
  const onError = (cause: unknown) => toast.error(errorMessage(cause));

  const send = useMutation({ mutationFn: sendFriendRequest, onError, onSettled });
  const accept = useMutation({ mutationFn: acceptFriendRequest, onError, onSettled });
  const remove = useMutation({ mutationFn: removeFriendship, onError, onSettled });

  return { send, accept, remove };
}
