'use client';

import PlusIcon from '@/assets/icons/plus.svg';
import UsersIcon from '@/assets/icons/users.svg';
import { ChatsButton } from '@/components/chat/chats-button';
import { useFriendsDrawer } from '@/components/friends/friends-drawer-context';
import { FriendsPanel } from '@/components/friends/friends-panel';
import { useFriends, useFriendsRealtime } from '@/components/friends/use-friends';
import { useParty } from '@/components/party/use-party';
import { Avatar } from '@/components/ui/avatar';
import { Drawer } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import type { User } from '@/lib/auth-context';
import { playerId } from '@/lib/friends';

const RAIL_AVATAR_LIMIT = 6;

export function FriendsDock({ user }: { user: User }) {
  const { intent, openDrawer, closeDrawer } = useFriendsDrawer();
  const { data } = useFriends(user.id);
  const { data: partyState } = useParty(user.id);
  useFriendsRealtime(user.id);

  const requests = (data?.incoming.length ?? 0) + (partyState?.invitations.length ?? 0);
  const friends = data?.friends ?? [];
  const hiddenCount = friends.length - RAIL_AVATAR_LIMIT;

  return (
    <>
      <nav
        aria-label="Friends"
        className="fixed top-20 right-4 z-40 hidden flex-col items-center gap-2 rounded-2xl border border-border bg-surface/90 p-2 shadow-2xl shadow-brand/10 backdrop-blur sm:flex"
      >
        <IconButton
          size="md"
          tone="brand"
          label={
            requests > 0
              ? `Friends, ${requests} new ${requests === 1 ? 'request' : 'requests'}`
              : 'Friends'
          }
          onClick={() => openDrawer('browse')}
        >
          <UsersIcon aria-hidden className="size-5" />
          {requests > 0 ? (
            <span
              aria-hidden
              className="absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground tabular-nums"
            >
              {requests}
            </span>
          ) : null}
        </IconButton>

        <ChatsButton userId={user.id} />

        <div className="hidden flex-col items-center gap-2 lg:flex">
          <IconButton size="md" tone="brand" label="Add a friend" onClick={() => openDrawer('add')}>
            <PlusIcon aria-hidden className="size-5" />
          </IconButton>

          {friends.length > 0 ? (
            <>
              <span aria-hidden className="my-0.5 h-px w-6 bg-border" />
              {friends.slice(0, RAIL_AVATAR_LIMIT).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  title={playerId(entry.user)}
                  aria-label={`${playerId(entry.user)}${entry.online ? ', online' : ''}, open friends`}
                  onClick={() => openDrawer('browse')}
                  className="cursor-pointer rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Avatar
                    name={entry.user.displayName ?? entry.user.nickname}
                    src={entry.user.avatarUrl}
                    online={entry.online}
                  />
                </button>
              ))}
              {hiddenCount > 0 ? (
                <IconButton
                  size="md"
                  label={`${hiddenCount} more friends`}
                  onClick={() => openDrawer('browse')}
                >
                  <span className="text-xs font-semibold">+{hiddenCount}</span>
                </IconButton>
              ) : null}
            </>
          ) : null}
        </div>
      </nav>

      <Drawer open={intent !== null} title="Friends" onClose={closeDrawer}>
        <FriendsPanel user={user} focusAddFriend={intent === 'add'} />
      </Drawer>
    </>
  );
}
