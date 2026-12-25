'use client';

import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMatchHistory, matchHistoryQueryKey } from '@/lib/matchmaking';
import { fetchMyRatings, ratingsQueryKey } from '@/lib/ratings';

export function useMyRatings(userId: string) {
  return useQuery({ queryKey: ratingsQueryKey(userId), queryFn: fetchMyRatings });
}

export function useMatchHistory(userId: string) {
  return useInfiniteQuery({
    queryKey: matchHistoryQueryKey(userId),
    queryFn: ({ pageParam }) => fetchMatchHistory(userId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useRefreshStats(userId: string) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ratingsQueryKey(userId) }),
      queryClient.invalidateQueries({ queryKey: matchHistoryQueryKey(userId) }),
    ]);
}
