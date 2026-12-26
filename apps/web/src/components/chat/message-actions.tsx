'use client';

import PencilIcon from '@/assets/icons/pencil.svg';
import ReplyIcon from '@/assets/icons/reply.svg';
import TrashIcon from '@/assets/icons/trash.svg';
import { useChatThread } from '@/components/chat/chat-thread-context';
import { useChatMutations } from '@/components/chat/use-chat';
import { IconButton } from '@/components/ui/icon-button';
import type { ChatMessage } from '@/lib/chat';

type MessageActionsProps = {
  userId: string;
  message: ChatMessage;
  own: boolean;
};

export function MessageActions({ userId, message, own }: MessageActionsProps) {
  const { replyTo, edit, draft, clearDraft } = useChatThread();
  const { deleteMessage } = useChatMutations(userId);

  function remove() {
    if (draft?.message.id === message.id) clearDraft();
    deleteMessage.mutate({ conversationId: message.conversationId, messageId: message.id });
  }

  return (
    <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
      <IconButton label="Reply" onClick={() => replyTo(message)}>
        <ReplyIcon aria-hidden className="size-4" />
      </IconButton>
      {own ? (
        <>
          <IconButton label="Edit message" tone="brand" onClick={() => edit(message)}>
            <PencilIcon aria-hidden className="size-4" />
          </IconButton>
          <IconButton
            label="Delete message"
            tone="danger"
            disabled={deleteMessage.isPending}
            onClick={remove}
          >
            <TrashIcon aria-hidden className="size-4" />
          </IconButton>
        </>
      ) : null}
    </div>
  );
}
