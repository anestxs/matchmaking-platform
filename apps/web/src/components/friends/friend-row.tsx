import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Avatar } from '@/components/ui/avatar';
import type { FriendUser } from '@/lib/friends';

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
  return (
    <li className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-hover">
      <span className={clsx('flex', muted && 'opacity-50')}>
        <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} online={online} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {user.nickname}
          <span className="text-muted">#{user.tag}</span>
          {online ? <span className="sr-only">, online</span> : null}
        </p>
        {detail ? <p className="truncate text-xs text-muted">{detail}</p> : null}
      </div>

      {children ? <div className="flex shrink-0 gap-1.5">{children}</div> : null}
    </li>
  );
}
