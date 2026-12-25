import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/avatar';
import type { FriendUser } from '@/lib/friends';

type FriendRowProps = {
  user: FriendUser;
  online?: boolean;
  children?: ReactNode;
};

export function FriendRow({ user, online = false, children }: FriendRowProps) {
  return (
    <li className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-hover">
      <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} online={online} />

      <p className="min-w-0 flex-1 truncate text-sm font-medium">
        {user.nickname}
        <span className="text-muted">#{user.tag}</span>
        {online ? <span className="sr-only">, online</span> : null}
      </p>

      {children ? <div className="flex shrink-0 gap-1.5">{children}</div> : null}
    </li>
  );
}
