import { Avatar } from '@/components/ui/avatar';
import { type Conversation, otherMember } from '@/lib/chat';

type ChatAvatarProps = {
  conversation: Conversation;
  userId: string;
};

export function ChatAvatar({ conversation, userId }: ChatAvatarProps) {
  if (conversation.type === 'GROUP') {
    return <Avatar name={conversation.name ?? 'Group'} />;
  }

  const other = otherMember(conversation, userId);

  return <Avatar name={other?.displayName ?? other?.nickname ?? '?'} src={other?.avatarUrl} />;
}
