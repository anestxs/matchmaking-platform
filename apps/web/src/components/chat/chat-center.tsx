'use client';

import { ChatEvents } from '@/components/chat/chat-events';
import { ChatPanel } from '@/components/chat/chat-panel';
import { useAuth } from '@/lib/auth-context';

export function ChatCenter() {
  const { user } = useAuth();

  if (!user) return null;

  const me = {
    id: user.id,
    nickname: user.nickname,
    tag: user.tag,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  };

  return (
    <>
      <ChatEvents key={`events-${user.id}`} userId={user.id} />
      <ChatPanel key={`panel-${user.id}`} me={me} />
    </>
  );
}
