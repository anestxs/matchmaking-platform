'use client';

import { toast } from 'sonner';
import UserCheckIcon from '@/assets/icons/user-check.svg';
import UserPlusIcon from '@/assets/icons/user-plus.svg';
import { useFriendMutations, useFriends } from '@/components/friends/use-friends';
import { IconButton } from '@/components/ui/icon-button';
import { type FriendUser, playerId } from '@/lib/friends';

type ProfileFriendButtonProps = {
  viewerId: string;
  user: FriendUser;
};

export function ProfileFriendButton({ viewerId, user }: ProfileFriendButtonProps) {
  const { data } = useFriends(viewerId);
  const { send } = useFriendMutations(viewerId);

  if (!data || user.id === viewerId) return null;

  const id = playerId(user);
  const isFriend = data.friends.some((entry) => entry.user.id === user.id);
  const sent = data.outgoing.some((entry) => entry.user.id === user.id);
  const received = data.incoming.some((entry) => entry.user.id === user.id);

  if (isFriend) {
    return (
      <IconButton label={`You and ${id} are friends`} size="md" aria-disabled>
        <UserCheckIcon aria-hidden className="size-5 text-brand" />
      </IconButton>
    );
  }

  return (
    <IconButton
      label={
        sent
          ? `Friend request to ${id} sent`
          : received
            ? `Accept the friend request from ${id}`
            : `Add ${id} as a friend`
      }
      tone="brand"
      size="md"
      disabled={sent || send.isPending}
      onClick={() =>
        send.mutate(id, {
          onSuccess: ({ status }) =>
            toast.success(
              status === 'accepted'
                ? `You and ${id} are now friends.`
                : `Friend request sent to ${id}.`,
            ),
        })
      }
    >
      <UserPlusIcon aria-hidden className="size-5" />
    </IconButton>
  );
}
