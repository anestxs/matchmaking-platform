'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { ChatMessageBubble } from '@/components/chat/chat-message-bubble';
import { useChatMutations, useMessages, useSendMessage } from '@/components/chat/use-chat';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { type Conversation, isSeen } from '@/lib/chat';
import type { FriendUser } from '@/lib/friends';

type ChatThreadProps = {
  me: FriendUser;
  conversation: Conversation;
};

export function ChatThread({ me, conversation }: ChatThreadProps) {
  const { data, isPending, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useMessages(conversation.id);
  const { markRead } = useChatMutations(me.id);
  const { retry } = useSendMessage(me.id, me);
  const rootRef = useRef<HTMLDivElement>(null);

  const messages = useMemo(() => data?.pages.flatMap((page) => page.items).reverse() ?? [], [data]);
  const latestId = messages.at(-1)?.id;
  const { unreadCount } = conversation;

  useLayoutEffect(() => {
    const scroller = rootRef.current?.closest('[data-dialog-body]');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }, [latestId]);

  useEffect(() => {
    if (unreadCount > 0 && !markRead.isPending) markRead.mutate(conversation.id);
  }, [conversation.id, unreadCount, markRead]);

  return (
    <div ref={rootRef} className="flex flex-1 flex-col justify-end gap-3">
      {isPending ? (
        <Loader size={28} label="Loading messages" className="self-center py-6" />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-sm text-muted">Could not load the messages.</p>
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : messages.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          No messages yet. Say hi to start the conversation.
        </p>
      ) : (
        <>
          {hasNextPage ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={isFetchingNextPage}
                loadingLabel="Loading earlier messages"
                onClick={() => void fetchNextPage()}
              >
                Load earlier messages
              </Button>
            </div>
          ) : null}
          <ol aria-label="Messages" className="flex flex-col gap-2 pt-2">
            {messages.map((message, index) => {
              const own = message.sender?.id === me.id;
              const previous = messages[index - 1];

              return (
                <ChatMessageBubble
                  key={message.id}
                  userId={me.id}
                  message={message}
                  own={own}
                  seen={own && isSeen(message, conversation, me.id)}
                  showSender={
                    conversation.type === 'GROUP' &&
                    !own &&
                    previous?.sender?.id !== message.sender?.id
                  }
                  onRetry={retry}
                />
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}
