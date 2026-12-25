import { Prisma } from '@matchmaking/db';

export const FRIEND_USER_SELECT = {
  id: true,
  nickname: true,
  tag: true,
  displayName: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

export const FRIENDSHIP_INCLUDE = {
  requester: { select: FRIEND_USER_SELECT },
  addressee: { select: FRIEND_USER_SELECT },
} satisfies Prisma.FriendshipInclude;

type FriendshipWithUsers = Prisma.FriendshipGetPayload<{
  include: typeof FRIENDSHIP_INCLUDE;
}>;

export function toFriendView(friendship: FriendshipWithUsers, userId: string) {
  return {
    id: friendship.id,
    user:
      friendship.requesterId === userId
        ? friendship.addressee
        : friendship.requester,
    updatedAt: friendship.updatedAt,
  };
}

export function friendshipPairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}
