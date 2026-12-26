'use client';

import PlusIcon from '@/assets/icons/plus.svg';
import { useChatDrawer } from '@/components/chat/chat-drawer-context';
import { ChatListRow } from '@/components/chat/chat-list-row';
import { useChats } from '@/components/chat/use-chat';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';

export function ChatList({ userId }: { userId: string }) {
  const { data, isPending, isError, refetch } = useChats(userId);
  const { show } = useChatDrawer();

  return (
    <div className="flex flex-col gap-4">
      <Button type="button" variant="secondary" onClick={() => show({ kind: 'new-group' })}>
        <PlusIcon aria-hidden className="size-4.5 text-brand" />
        New group
      </Button>

      {isPending ? (
        <Loader size={28} label="Loading your chats" className="self-center py-6" />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-sm text-muted">Could not load your chats.</p>
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
          No conversations yet. Message a friend from your friends list to start one.
        </p>
      ) : (
        <ul className="-mx-2 flex flex-col gap-0.5">
          {data.map((conversation) => (
            <ChatListRow
              key={conversation.id}
              conversation={conversation}
              userId={userId}
              onOpen={() => show({ kind: 'thread', conversationId: conversation.id })}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
