'use client';

import { toast } from 'sonner';
import UserPlusIcon from '@/assets/icons/user-plus.svg';
import { FriendRow } from '@/components/friends/friend-row';
import { useFriends } from '@/components/friends/use-friends';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { IconButton } from '@/components/ui/icon-button';
import { playerId } from '@/lib/friends';
import type { Tournament } from '@/lib/tournaments';

type InviteFriendsListProps = {
  userId: string;
  tournament: Tournament;
};

export function InviteFriendsList({ userId, tournament }: InviteFriendsListProps) {
  const { data } = useFriends(userId);
  const { invite } = useTournamentMutations(userId);

  const taken = new Set([
    ...tournament.participants.map((participant) => participant.user.id),
    ...tournament.invitations.map((invitation) => invitation.user.id),
  ]);
  const friends = (data?.friends ?? [])
    .filter((friend) => !taken.has(friend.user.id))
    .sort((a, b) => Number(b.online) - Number(a.online));

  if (friends.length === 0) return null;

  return (
    <div>
      <p className="text-xs font-semibold tracking-wider text-muted uppercase">Your friends</p>
      <ul className="mt-2 flex max-h-60 flex-col overflow-y-auto">
        {friends.map(({ user, online }) => (
          <FriendRow key={user.id} user={user} online={online}>
            <IconButton
              label={`Invite ${playerId(user)}`}
              tone="brand"
              disabled={invite.isPending && invite.variables.nickname === user.nickname}
              onClick={() =>
                invite.mutate(
                  { tournamentId: tournament.id, nickname: user.nickname, tag: user.tag },
                  { onSuccess: () => toast.success(`Invited ${playerId(user)}.`) },
                )
              }
            >
              <UserPlusIcon aria-hidden className="size-4" />
            </IconButton>
          </FriendRow>
        ))}
      </ul>
    </div>
  );
}
