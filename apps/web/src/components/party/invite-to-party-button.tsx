'use client';

import { toast } from 'sonner';
import PlusIcon from '@/assets/icons/plus.svg';
import { useParty, usePartyMutations } from '@/components/party/use-party';
import { IconButton } from '@/components/ui/icon-button';
import { type FriendUser, playerId } from '@/lib/friends';
import { friendActivity } from '@/lib/party';

type InviteToPartyButtonProps = {
  userId: string;
  friend: FriendUser;
};

export function InviteToPartyButton({ userId, friend }: InviteToPartyButtonProps) {
  const { data } = useParty(userId);
  const { invite } = usePartyMutations(userId);
  const party = data?.party;

  const canInvite =
    data !== undefined &&
    friendActivity(data, friend.id) === null &&
    (!party ||
      (party.leaderId === userId &&
        party.members.length < party.size &&
        !party.members.some((member) => member.user.id === friend.id) &&
        !party.invitations.some((invitation) => invitation.user.id === friend.id)));

  if (!canInvite) return null;

  const id = playerId(friend);

  return (
    <IconButton
      label={`Invite ${id} to your party`}
      tone="brand"
      disabled={invite.isPending && invite.variables === friend.id}
      onClick={() =>
        invite.mutate(friend.id, {
          onSuccess: () => toast.success(`Invited ${id} to your party.`),
        })
      }
    >
      <PlusIcon aria-hidden className="size-4" />
    </IconButton>
  );
}
