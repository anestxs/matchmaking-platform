'use client';

import { toast } from 'sonner';
import LogInCancelIcon from '@/assets/icons/log-in-cancel.svg';
import { useParty, usePartyMutations } from '@/components/party/use-party';
import { IconButton } from '@/components/ui/icon-button';
import { type FriendUser, playerId } from '@/lib/friends';

type CancelJoinRequestButtonProps = {
  userId: string;
  friend: FriendUser;
};

export function CancelJoinRequestButton({ userId, friend }: CancelJoinRequestButtonProps) {
  const { data } = useParty(userId);
  const { cancelJoinRequest } = usePartyMutations(userId);
  const requestId = data?.friendParties.find((entry) => entry.friendId === friend.id)?.requestId;

  if (!requestId) return null;

  return (
    <IconButton
      label={`Cancel your request to join ${playerId(friend)}'s party`}
      tone="danger"
      disabled={cancelJoinRequest.isPending && cancelJoinRequest.variables === requestId}
      onClick={() =>
        cancelJoinRequest.mutate(requestId, {
          onSuccess: () => toast.success('Join request canceled.'),
        })
      }
    >
      <LogInCancelIcon aria-hidden className="size-4" />
    </IconButton>
  );
}
