import { api } from '@/lib/api';
import type { Mode } from '@/lib/party';

export type ModeRating = {
  mode: Mode;
  mmr: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
};

export function ratingsQueryKey(userId: string) {
  return ['ratings', userId] as const;
}

export function winRate({ wins, gamesPlayed }: ModeRating) {
  return gamesPlayed === 0 ? 0 : Math.round((wins / gamesPlayed) * 100);
}

export function fetchMyRatings() {
  return api<ModeRating[]>('/ratings/me');
}

export function mainRating(ratings: ModeRating[]) {
  return ratings.reduce<ModeRating | null>(
    (best, rating) =>
      rating.gamesPlayed > 0 && rating.gamesPlayed > (best?.gamesPlayed ?? 0) ? rating : best,
    null,
  );
}
