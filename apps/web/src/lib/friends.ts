import { api } from '@/lib/api';

export type FriendUser = {
  id: string;
  nickname: string;
  tag: string;
  displayName: string | null;
  avatarUrl: string | null;
};

export type FriendEntry = {
  id: string;
  user: FriendUser;
  updatedAt: string;
};

export type Friend = FriendEntry & { online: boolean };

export type FriendsList = {
  friends: Friend[];
  incoming: FriendEntry[];
  outgoing: FriendEntry[];
};

export type FriendRequestResult = { status: 'pending' | 'accepted' };

export const PLAYER_ID_PATTERN = /^[A-Za-z0-9_]{3,20}#\d{4}$/;

export function friendsQueryKey(userId: string) {
  return ['friends', userId] as const;
}

export function playerId(user: Pick<FriendUser, 'nickname' | 'tag'>) {
  return `${user.nickname}#${user.tag}`;
}

export function fetchFriends() {
  return api<FriendsList>('/friends');
}

export function sendFriendRequest(id: string) {
  const [nickname, tag] = id.split('#');

  return api<FriendRequestResult>('/friends', {
    method: 'POST',
    body: JSON.stringify({ nickname, tag }),
  });
}

export function acceptFriendRequest(friendshipId: string) {
  return api<{ success: boolean }>(`/friends/${friendshipId}/accept`, { method: 'POST' });
}

export function removeFriendship(friendshipId: string) {
  return api<{ success: boolean }>(`/friends/${friendshipId}`, { method: 'DELETE' });
}
