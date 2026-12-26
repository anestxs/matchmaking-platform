'use client';

import MessageIcon from '@/assets/icons/message.svg';
import { useChatDrawer } from '@/components/chat/chat-drawer-context';
import { useChatMutations } from '@/components/chat/use-chat';
import { IconButton } from '@/components/ui/icon-button';
import { type FriendUser, playerId } from '@/lib/friends';

type MessageFriendButtonProps = {
  userId: string;
  friend: FriendUser;
  onOpen?: () => void;
};

export function MessageFriendButton({ userId, friend, onOpen }: MessageFriendButtonProps) {
  const { openDirect } = useChatMutations(userId);
  const { show } = useChatDrawer();

  return (
    <IconButton
      label={`Message ${playerId(friend)}`}
      tone="brand"
      disabled={openDirect.isPending}
      onClick={() =>
        openDirect.mutate(friend.id, {
          onSuccess: (conversation) => {
            onOpen?.();
            show({ kind: 'thread', conversationId: conversation.id });
          },
        })
      }
    >
      <MessageIcon aria-hidden className="size-4" />
    </IconButton>
  );
}
