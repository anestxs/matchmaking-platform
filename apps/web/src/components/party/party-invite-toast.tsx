'use client';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import type { FriendUser } from '@/lib/friends';

type PartyInviteToastProps = {
  user: FriendUser;
  message: string;
  onAccept: () => void;
  onDecline: () => void;
};

export function PartyInviteToast({ user, message, onAccept, onDecline }: PartyInviteToastProps) {
  return (
    <div className="flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-4 rounded-2xl border border-border bg-surface p-4 text-foreground shadow-2xl shadow-brand/10">
      <div className="flex items-center gap-3">
        <Avatar name={user.displayName ?? user.nickname} src={user.avatarUrl} />
        <p className="min-w-0 text-sm font-medium">{message}</p>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={onDecline}>
          Decline
        </Button>
        <Button type="button" size="sm" onClick={onAccept}>
          Accept
        </Button>
      </div>
    </div>
  );
}
