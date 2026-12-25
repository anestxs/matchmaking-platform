'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/error-message';
import {
  acceptFriendRequest,
  fetchFriends,
  type FriendsList,
  friendsQueryKey,
  removeFriendship,
  sendFriendRequest,
} from '@/lib/friends';
import { type PresenceChange, RealtimeEvent } from '@/lib/realtime';
import { useRealtimeEvent } from '@/lib/realtime-provider';

export function useFriends(userId: string) {
  return useQuery({ queryKey: friendsQueryKey(userId), queryFn: fetchFriends });
}

export function useFriendsRealtime(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = friendsQueryKey(userId);
  const refetch = () => queryClient.invalidateQueries({ queryKey });

  useRealtimeEvent('connect', refetch);
  useRealtimeEvent(RealtimeEvent.FriendsChanged, refetch);
  useRealtimeEvent<PresenceChange>(RealtimeEvent.PresenceChanged, ({ userId: friendId, online }) =>
    queryClient.setQueryData<FriendsList>(queryKey, (list) =>
      list
        ? {
            ...list,
            friends: list.friends
              .map((entry) => (entry.user.id === friendId ? { ...entry, online } : entry))
              .sort(
                (a, b) =>
                  Number(b.online) - Number(a.online) ||
                  a.user.nickname.localeCompare(b.user.nickname),
              ),
          }
        : list,
    ),
  );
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
