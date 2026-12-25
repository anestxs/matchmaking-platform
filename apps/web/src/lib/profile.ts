import { api } from '@/lib/api';
import type { FriendUser } from '@/lib/friends';
import type { ModeRating } from '@/lib/ratings';

export type PlayerProfile = {
  user: FriendUser & { createdAt: string };
  ratings: ModeRating[];
};

export function playerProfileQueryKey(userId: string) {
  return ['profile', userId] as const;
}

export function fetchPlayerProfile(userId: string) {
  return api<PlayerProfile>(`/users/${userId}`);
}
