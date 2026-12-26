'use client';

import { ChatComposer } from '@/components/chat/chat-composer';
import { useFriends } from '@/components/friends/use-friends';
import { type Conversation, otherMember } from '@/lib/chat';
import type { FriendUser } from '@/lib/friends';

type ChatThreadFooterProps = {
  me: FriendUser;
  conversation: Conversation;
};

export function ChatThreadFooter({ me, conversation }: ChatThreadFooterProps) {
  const { data: friends } = useFriends(me.id);
  const other = otherMember(conversation, me.id);

  const blockedReason =
    conversation.type === 'GROUP'
      ? null
      : !other
        ? 'This player deleted their account.'
        : friends && !friends.friends.some((entry) => entry.user.id === other.id)
          ? 'You can only message your friends.'
          : null;

  if (blockedReason) {
    return <p className="py-2 text-center text-sm text-muted">{blockedReason}</p>;
  }

  return <ChatComposer me={me} conversationId={conversation.id} />;
}
