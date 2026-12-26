import clsx from 'clsx';
import { ChatAvatar } from '@/components/chat/chat-avatar';
import { chatTime } from '@/components/chat/chat-time';
import { type Conversation, conversationTitle, messagePreview } from '@/lib/chat';

type ChatListRowProps = {
  conversation: Conversation;
  userId: string;
  onOpen: () => void;
};

export function ChatListRow({ conversation, userId, onOpen }: ChatListRowProps) {
  const { lastMessage, unreadCount } = conversation;
  const unread = unreadCount > 0;

  const preview = lastMessage
    ? `${lastMessage.sender?.id === userId ? 'You: ' : conversation.type === 'GROUP' && lastMessage.sender ? `${lastMessage.sender.nickname}: ` : ''}${messagePreview(lastMessage)}`
    : conversation.type === 'GROUP'
      ? `${conversation.members.length} members`
      : 'No messages yet';

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <ChatAvatar conversation={conversation} userId={userId} />

        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className={clsx('truncate text-sm', unread ? 'font-semibold' : 'font-medium')}>
              {conversationTitle(conversation, userId)}
            </span>
            {lastMessage ? (
              <span className="shrink-0 text-xs text-muted tabular-nums">
                {chatTime(lastMessage.createdAt)}
              </span>
            ) : null}
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className={clsx('truncate text-xs', unread ? 'text-foreground' : 'text-muted')}>
              {preview}
            </span>
            {unread ? (
              <span className="flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground tabular-nums">
                {unreadCount}
                <span className="sr-only"> unread</span>
              </span>
            ) : null}
          </span>
        </span>
      </button>
    </li>
  );
}
