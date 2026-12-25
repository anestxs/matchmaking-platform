'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';
import { useOpenPlayerProfile } from '@/components/profile/player-profile-context';
import { Avatar } from '@/components/ui/avatar';
import { type FriendUser, playerId } from '@/lib/friends';

type FriendRowProps = {
  user: FriendUser;
  online?: boolean;
  detail?: string;
  muted?: boolean;
  children?: ReactNode;
};

export function FriendRow({
  user,
  online = false,
  detail,
  muted = false,
  children,
}: FriendRowProps) {
  const openProfile = useOpenPlayerProfile();

  const identity = (
    <>
      <span className={clsx('flex', muted && 'opacity-50')}>
        <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} online={online} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          <span className="transition-colors group-hover:text-brand">{user.nickname}</span>
          <span className="text-muted">#{user.tag}</span>
          {online ? <span className="sr-only">, online</span> : null}
        </span>
        {detail ? <span className="block truncate text-xs text-muted">{detail}</span> : null}
      </span>
    </>
  );

  return (
    <li className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-hover">
      {openProfile ? (
        <button
          type="button"
          title={`View ${playerId(user)}'s profile`}
          onClick={() => openProfile(user.id)}
          className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {identity}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{identity}</div>
      )}

      {children ? <div className="flex shrink-0 gap-1.5">{children}</div> : null}
    </li>
  );
}
