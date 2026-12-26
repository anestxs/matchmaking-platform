'use client';

import { createContext, type ReactNode, use, useMemo, useState } from 'react';
import type { ChatMessage } from '@/lib/chat';

type ChatDraft = { mode: 'reply' | 'edit'; message: ChatMessage } | null;

type ChatThreadContextValue = {
  draft: ChatDraft;
  replyTo: (message: ChatMessage) => void;
  edit: (message: ChatMessage) => void;
  clearDraft: () => void;
};

const ChatThreadContext = createContext<ChatThreadContextValue | null>(null);

type ChatThreadProviderProps = {
  conversationId: string | null;
  children: ReactNode;
};

export function ChatThreadProvider({ conversationId, children }: ChatThreadProviderProps) {
  const [draft, setDraft] = useState<ChatDraft>(null);
  const [syncedId, setSyncedId] = useState(conversationId);

  if (conversationId !== syncedId) {
    setSyncedId(conversationId);
    setDraft(null);
  }

  const value = useMemo(
    () => ({
      draft,
      replyTo: (message: ChatMessage) => setDraft({ mode: 'reply', message }),
      edit: (message: ChatMessage) => setDraft({ mode: 'edit', message }),
      clearDraft: () => setDraft(null),
    }),
    [draft],
  );

  return <ChatThreadContext value={value}>{children}</ChatThreadContext>;
}

export function useChatThread(): ChatThreadContextValue {
  const context = use(ChatThreadContext);

  if (!context) {
    throw new Error('useChatThread must be used inside <ChatThreadProvider>.');
  }

  return context;
}
