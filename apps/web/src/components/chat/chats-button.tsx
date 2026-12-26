'use client';

import MessageIcon from '@/assets/icons/message.svg';
import { useChatDrawer } from '@/components/chat/chat-drawer-context';
import { useUnreadChats } from '@/components/chat/use-chat';
import { IconButton } from '@/components/ui/icon-button';

export function ChatsButton({ userId }: { userId: string }) {
  const { show } = useChatDrawer();
  const unread = useUnreadChats(userId);

  return (
    <IconButton
      size="md"
      tone="brand"
      label={unread > 0 ? `Chats, ${unread} unread` : 'Chats'}
      onClick={() => show({ kind: 'list' })}
    >
      <MessageIcon aria-hidden className="size-5" />
      {unread > 0 ? (
        <span
          aria-hidden
          className="absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground tabular-nums"
        >
          {unread > 99 ? '99+' : unread}
        </span>
      ) : null}
    </IconButton>
  );
}
