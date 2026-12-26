'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useChatDrawer } from '@/components/chat/chat-drawer-context';
import { useChatCache } from '@/components/chat/use-chat';
import { type ChatMessage, type ChatReadEvent, chatsQueryKey, type Conversation } from '@/lib/chat';
import { playerId } from '@/lib/friends';
import { RealtimeEvent } from '@/lib/realtime';
import { useRealtimeEvent } from '@/lib/realtime-provider';

const PREVIEW_LENGTH = 120;

export function ChatEvents({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const cache = useChatCache(userId);
  const { open, view, show } = useChatDrawer();
  const toastIds = useRef(new Map<string, Set<string>>());

  function dismissToasts(conversationId: string) {
    toastIds.current.get(conversationId)?.forEach((id) => toast.dismiss(id));
    toastIds.current.delete(conversationId);
  }

  const openThreadId = open && view.kind === 'thread' ? view.conversationId : null;

  useEffect(() => {
    if (openThreadId) dismissToasts(openThreadId);
  }, [openThreadId]);

  useRealtimeEvent<ChatMessage>(RealtimeEvent.ChatMessage, (message) => {
    const own = message.sender?.id === userId;
    cache.addMessage(message, !own);

    const viewing =
      open && view.kind === 'thread' && view.conversationId === message.conversationId;

    if (own || viewing || !message.sender) return;

    const conversation = queryClient
      .getQueryData<Conversation[]>(chatsQueryKey(userId))
      ?.find((entry) => entry.id === message.conversationId);
    const from =
      conversation?.type === 'GROUP'
        ? `${message.sender.nickname} in ${conversation.name ?? 'a group'}`
        : playerId(message.sender);

    const ids = toastIds.current.get(message.conversationId) ?? new Set<string>();
    toastIds.current.set(message.conversationId, ids.add(message.id));

    toast(from, {
      id: message.id,
      description:
        message.body.length > PREVIEW_LENGTH
          ? `${message.body.slice(0, PREVIEW_LENGTH)}...`
          : message.body,
      action: {
        label: 'Reply',
        onClick: () => show({ kind: 'thread', conversationId: message.conversationId }),
      },
    });
  });

  useRealtimeEvent(RealtimeEvent.ChatChanged, () => void cache.refreshList());

  useRealtimeEvent<ChatMessage>(RealtimeEvent.ChatMessageUpdated, (message) => {
    cache.patchMessage(message);
    if (message.deletedAt) toast.dismiss(message.id);
  });

  useRealtimeEvent<ChatReadEvent>(RealtimeEvent.ChatRead, (event) => {
    cache.applyRead(event);
    if (event.userId === userId) dismissToasts(event.conversationId);
  });

  useRealtimeEvent('connect', () => void queryClient.invalidateQueries({ queryKey: ['chats'] }));

  return null;
}
