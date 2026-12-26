'use client';

import { createContext, type ReactNode, use, useMemo, useState } from 'react';

export type ChatView =
  | { kind: 'list' }
  | { kind: 'thread'; conversationId: string }
  | { kind: 'new-group' }
  | { kind: 'settings'; conversationId: string };

export type ChatDirection = 'forward' | 'back';

const DEPTH: Record<ChatView['kind'], number> = {
  list: 0,
  'new-group': 1,
  thread: 1,
  settings: 2,
};

type ChatDrawerState = {
  open: boolean;
  view: ChatView;
  direction: ChatDirection;
};

type ChatDrawerContextValue = ChatDrawerState & {
  show: (view: ChatView) => void;
  close: () => void;
};

const ChatDrawerContext = createContext<ChatDrawerContextValue | null>(null);

export function ChatDrawerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ChatDrawerState>({
    open: false,
    view: { kind: 'list' },
    direction: 'forward',
  });

  const value = useMemo(
    () => ({
      ...state,
      show: (view: ChatView) =>
        setState((current) => ({
          open: true,
          view,
          direction:
            current.open && DEPTH[view.kind] < DEPTH[current.view.kind] ? 'back' : 'forward',
        })),
      close: () => setState((current) => ({ ...current, open: false })),
    }),
    [state],
  );

  return <ChatDrawerContext value={value}>{children}</ChatDrawerContext>;
}

export function useChatDrawer(): ChatDrawerContextValue {
  const context = use(ChatDrawerContext);

  if (!context) {
    throw new Error('useChatDrawer must be used inside <ChatDrawerProvider>.');
  }

  return context;
}
