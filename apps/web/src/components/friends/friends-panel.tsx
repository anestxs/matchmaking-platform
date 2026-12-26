'use client';

import { toast } from 'sonner';
import CheckIcon from '@/assets/icons/check.svg';
import XIcon from '@/assets/icons/x.svg';
import { MessageFriendButton } from '@/components/chat/message-friend-button';
import { AddFriendForm } from '@/components/friends/add-friend-form';
import { FriendRow } from '@/components/friends/friend-row';
import { useFriendsDrawer } from '@/components/friends/friends-drawer-context';
import { FriendsGroup } from '@/components/friends/friends-group';
import { useFriendMutations, useFriends } from '@/components/friends/use-friends';
import { AskToJoinButton } from '@/components/party/ask-to-join-button';
import { CancelJoinRequestButton } from '@/components/party/cancel-join-request-button';
import { InviteToPartyButton } from '@/components/party/invite-to-party-button';
import { PartyInvitesGroup } from '@/components/party/party-invites-group';
import { useParty } from '@/components/party/use-party';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Loader } from '@/components/ui/loader';
import type { User } from '@/lib/auth-context';
import { type FriendEntry, playerId } from '@/lib/friends';
import { friendPartyDetail } from '@/lib/party';

type FriendsPanelProps = {
  user: User;
  focusAddFriend?: boolean;
};

export function FriendsPanel({ user, focusAddFriend = false }: FriendsPanelProps) {
  const { data, isPending, isError, refetch } = useFriends(user.id);
  const { accept, remove } = useFriendMutations(user.id);
  const { data: partyState } = useParty(user.id);
  const { closeDrawer } = useFriendsDrawer();

  const isBusy = (entry: FriendEntry) =>
    (accept.isPending && accept.variables === entry.id) ||
    (remove.isPending && remove.variables === entry.id);

  function removeEntry(entry: FriendEntry, message: string) {
    remove.mutate(entry.id, { onSuccess: () => toast.success(message) });
  }

  return (
    <div className="flex flex-col gap-5">
      <AddFriendForm userId={user.id} autoFocus={focusAddFriend} />

      {isPending ? (
        <Loader size={28} label="Loading friends" className="self-center py-6" />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-sm text-muted">Could not load your friends.</p>
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <PartyInvitesGroup userId={user.id} />

          {data.incoming.length > 0 ? (
            <FriendsGroup title="Requests" count={data.incoming.length}>
              {data.incoming.map((entry) => (
                <FriendRow key={entry.id} user={entry.user}>
                  <IconButton
                    label={`Accept ${playerId(entry.user)}`}
                    tone="brand"
                    disabled={isBusy(entry)}
                    onClick={() =>
                      accept.mutate(entry.id, {
                        onSuccess: () =>
                          toast.success(`You and ${playerId(entry.user)} are now friends.`),
                      })
                    }
                  >
                    <CheckIcon aria-hidden className="size-4" />
                  </IconButton>
                  <IconButton
                    label={`Decline ${playerId(entry.user)}`}
                    tone="danger"
                    disabled={isBusy(entry)}
                    onClick={() => removeEntry(entry, 'Friend request declined.')}
                  >
                    <XIcon aria-hidden className="size-4" />
                  </IconButton>
                </FriendRow>
              ))}
            </FriendsGroup>
          ) : null}

          <FriendsGroup title="Friends" count={data.friends.length}>
            {data.friends.length > 0 ? (
              data.friends.map((entry) => (
                <FriendRow
                  key={entry.id}
                  user={entry.user}
                  online={entry.online}
                  detail={friendPartyDetail(partyState, entry.user.id)}
                >
                  <AskToJoinButton userId={user.id} friend={entry.user} />
                  <CancelJoinRequestButton userId={user.id} friend={entry.user} />
                  <InviteToPartyButton userId={user.id} friend={entry.user} />
                  <MessageFriendButton userId={user.id} friend={entry.user} onOpen={closeDrawer} />
                  <IconButton
                    label={`Remove ${playerId(entry.user)} from friends`}
                    tone="danger"
                    disabled={isBusy(entry)}
                    onClick={() =>
                      removeEntry(entry, `Removed ${playerId(entry.user)} from friends.`)
                    }
                  >
                    <XIcon aria-hidden className="size-4" />
                  </IconButton>
                </FriendRow>
              ))
            ) : (
              <li className="px-2 py-3 text-sm text-muted">
                No friends yet. Add someone by their nickname#tag.
              </li>
            )}
          </FriendsGroup>

          {data.outgoing.length > 0 ? (
            <FriendsGroup title="Sent" count={data.outgoing.length}>
              {data.outgoing.map((entry) => (
                <FriendRow key={entry.id} user={entry.user}>
                  <IconButton
                    label={`Cancel request to ${playerId(entry.user)}`}
                    disabled={isBusy(entry)}
                    onClick={() => removeEntry(entry, 'Friend request canceled.')}
                  >
                    <XIcon aria-hidden className="size-4" />
                  </IconButton>
                </FriendRow>
              ))}
            </FriendsGroup>
          ) : null}
        </div>
      )}
    </div>
  );
}
