'use client';

import { toast } from 'sonner';
import CheckIcon from '@/assets/icons/check.svg';
import XIcon from '@/assets/icons/x.svg';
import { FriendRow } from '@/components/friends/friend-row';
import { FriendsGroup } from '@/components/friends/friends-group';
import { useParty, usePartyMutations } from '@/components/party/use-party';
import { IconButton } from '@/components/ui/icon-button';
import { playerId } from '@/lib/friends';
import { invitationDetail } from '@/lib/party';

export function PartyInvitesGroup({ userId }: { userId: string }) {
  const { data } = useParty(userId);
  const { accept, decline } = usePartyMutations(userId);
  const invitations = data?.invitations ?? [];

  if (invitations.length === 0) return null;

  const isBusy = (id: string) =>
    (accept.isPending && accept.variables === id) ||
    (decline.isPending && decline.variables === id);

  return (
    <FriendsGroup title="Party invites" count={invitations.length}>
      {invitations.map((invitation) => {
        const inviter = playerId(invitation.inviter);

        return (
          <FriendRow
            key={invitation.id}
            user={invitation.inviter}
            detail={invitationDetail(invitation)}
          >
            <IconButton
              label={`Join ${inviter}'s party`}
              tone="brand"
              disabled={isBusy(invitation.id)}
              onClick={() =>
                accept.mutate(invitation.id, {
                  onSuccess: () => toast.success(`You joined ${inviter}'s party.`),
                })
              }
            >
              <CheckIcon aria-hidden className="size-4" />
            </IconButton>
            <IconButton
              label={`Decline ${inviter}'s party invite`}
              tone="danger"
              disabled={isBusy(invitation.id)}
              onClick={() =>
                decline.mutate(invitation.id, {
                  onSuccess: () => toast.success('Party invite declined.'),
                })
              }
            >
              <XIcon aria-hidden className="size-4" />
            </IconButton>
          </FriendRow>
        );
      })}
    </FriendsGroup>
  );
}
