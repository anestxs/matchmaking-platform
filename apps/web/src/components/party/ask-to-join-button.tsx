'use client';

import { toast } from 'sonner';
import LogInIcon from '@/assets/icons/log-in.svg';
import { useParty, usePartyMutations } from '@/components/party/use-party';
import { IconButton } from '@/components/ui/icon-button';
import { type FriendUser, playerId } from '@/lib/friends';

type AskToJoinButtonProps = {
  userId: string;
  friend: FriendUser;
};

export function AskToJoinButton({ userId, friend }: AskToJoinButtonProps) {
  const { data } = useParty(userId);
  const { requestToJoin } = usePartyMutations(userId);
  const friendParty = data?.friendParties.find((entry) => entry.friendId === friend.id);

  const canAsk =
    friendParty !== undefined &&
    friendParty.partyId !== data?.party?.id &&
    friendParty.memberCount < friendParty.size &&
    !friendParty.requestId;

  if (!canAsk) return null;

  const id = playerId(friend);

  return (
    <IconButton
      label={`Ask to join ${id}'s party`}
      tone="brand"
      disabled={requestToJoin.isPending && requestToJoin.variables === friendParty.partyId}
      onClick={() =>
        requestToJoin.mutate(friendParty.partyId, {
          onSuccess: () => toast.success(`Asked to join ${id}'s party.`),
        })
      }
    >
      <LogInIcon aria-hidden className="size-4" />
    </IconButton>
  );
}
