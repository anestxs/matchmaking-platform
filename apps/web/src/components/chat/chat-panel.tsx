'use client';

import clsx from 'clsx';
import SettingsIcon from '@/assets/icons/settings.svg';
import { type ChatView, useChatDrawer } from '@/components/chat/chat-drawer-context';
import { ChatList } from '@/components/chat/chat-list';
import { ChatThread } from '@/components/chat/chat-thread';
import { ChatThreadProvider } from '@/components/chat/chat-thread-context';
import { ChatThreadFooter } from '@/components/chat/chat-thread-footer';
import { GroupSettings } from '@/components/chat/group-settings';
import { NewGroupForm } from '@/components/chat/new-group-form';
import { useChats } from '@/components/chat/use-chat';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { conversationTitle } from '@/lib/chat';
import type { FriendUser } from '@/lib/friends';

export function ChatPanel({ me }: { me: FriendUser }) {
  const { open, view, direction, show, close } = useChatDrawer();
  const { data } = useChats(me.id);

  const conversation =
    'conversationId' in view ? data?.find((entry) => entry.id === view.conversationId) : undefined;
  const current: ChatView = 'conversationId' in view && !conversation ? { kind: 'list' } : view;
  const viewKey =
    'conversationId' in current ? `${current.kind}-${current.conversationId}` : current.kind;

  const title =
    current.kind === 'new-group'
      ? 'New group'
      : current.kind === 'settings'
        ? 'Group settings'
        : current.kind === 'thread' && conversation
          ? conversationTitle(conversation, me.id)
          : 'Chats';

  const back =
    current.kind === 'list'
      ? undefined
      : current.kind === 'settings'
        ? () => show({ kind: 'thread', conversationId: current.conversationId })
        : () => show({ kind: 'list' });

  const thread = current.kind === 'thread' && conversation ? conversation : null;
  const animation = clsx(
    direction === 'forward' ? 'animate-slide-forward' : 'animate-slide-back',
    'motion-reduce:animate-none',
  );

  return (
    <ChatThreadProvider conversationId={thread?.id ?? null}>
      <Drawer
        open={open}
        title={title}
        size="lg"
        onClose={close}
        onBack={back}
        headerActions={
          thread?.type === 'GROUP' ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => show({ kind: 'settings', conversationId: thread.id })}
            >
              <SettingsIcon aria-hidden className="size-4" />
              {thread.members.length} members
            </Button>
          ) : null
        }
        footer={
          thread ? (
            <div key={viewKey} className={animation}>
              <ChatThreadFooter me={me} conversation={thread} />
            </div>
          ) : null
        }
      >
        <div key={viewKey} className={clsx('flex min-h-full flex-col', animation)}>
          {thread ? (
            <ChatThread me={me} conversation={thread} />
          ) : current.kind === 'settings' && conversation ? (
            <GroupSettings userId={me.id} conversation={conversation} />
          ) : current.kind === 'new-group' ? (
            <NewGroupForm userId={me.id} />
          ) : (
            <ChatList userId={me.id} />
          )}
        </div>
      </Drawer>
    </ChatThreadProvider>
  );
}
