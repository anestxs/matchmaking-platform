import { api } from '@/lib/api';
import { type FriendUser, playerId } from '@/lib/friends';

export type ChatRole = 'MEMBER' | 'ADMIN';

export type ChatReply = {
  id: string;
  body: string;
  deleted: boolean;
  sender: FriendUser | null;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  body: string;
  sender: FriendUser | null;
  replyTo: ChatReply | null;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  delivery?: 'sending' | 'failed';
};

export type ChatReadEvent = {
  conversationId: string;
  userId: string;
  lastReadAt: string;
};

export type ChatMember = {
  user: FriendUser;
  role: ChatRole;
  joinedAt: string;
  lastReadAt: string;
};

export type Conversation = {
  id: string;
  type: 'DIRECT' | 'GROUP';
  name: string | null;
  ownerId: string | null;
  members: ChatMember[];
  lastMessage: ChatMessage | null;
  lastMessageAt: string | null;
  unreadCount: number;
};

export type MessagePage = {
  items: ChatMessage[];
  nextCursor: string | null;
};

export const MESSAGE_MAX_LENGTH = 2000;
export const GROUP_NAME_MAX_LENGTH = 50;

export function chatsQueryKey(userId: string) {
  return ['chats', userId] as const;
}

export function messagesQueryKey(conversationId: string) {
  return ['chats', 'messages', conversationId] as const;
}

export function otherMember(conversation: Conversation, userId: string) {
  return conversation.members.find((member) => member.user.id !== userId)?.user ?? null;
}

export function conversationTitle(conversation: Conversation, userId: string) {
  if (conversation.type === 'GROUP') return conversation.name ?? 'Group chat';

  const other = otherMember(conversation, userId);
  return other ? playerId(other) : 'Deleted player';
}

export function isSeen(message: ChatMessage, conversation: Conversation, userId: string) {
  const others = conversation.members.filter((member) => member.user.id !== userId);

  return (
    others.length > 0 &&
    others.every((member) => new Date(member.lastReadAt) >= new Date(message.createdAt))
  );
}

export function messagePreview(message: Pick<ChatMessage, 'body' | 'deletedAt'>) {
  return message.deletedAt ? 'Message deleted' : message.body;
}

export function canManageGroup(conversation: Conversation, userId: string) {
  return (
    conversation.type === 'GROUP' &&
    (conversation.ownerId === userId ||
      conversation.members.some((member) => member.user.id === userId && member.role === 'ADMIN'))
  );
}

export function fetchChats() {
  return api<Conversation[]>('/chats');
}

export function fetchMessages(conversationId: string, cursor: string | null) {
  return api<MessagePage>(`/chats/${conversationId}/messages${cursor ? `?cursor=${cursor}` : ''}`);
}

export function openDirectChat(userId: string) {
  return api<Conversation>('/chats/direct', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export function createGroupChat(input: { name: string; memberIds: string[] }) {
  return api<Conversation>('/chats/groups', { method: 'POST', body: JSON.stringify(input) });
}

export function sendChatMessage({
  conversationId,
  body,
  replyToId,
}: {
  conversationId: string;
  body: string;
  replyToId?: string;
}) {
  return api<ChatMessage>(`/chats/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body, replyToId }),
  });
}

export function editChatMessage({
  conversationId,
  messageId,
  body,
}: {
  conversationId: string;
  messageId: string;
  body: string;
}) {
  return api<ChatMessage>(`/chats/${conversationId}/messages/${messageId}`, {
    method: 'PATCH',
    body: JSON.stringify({ body }),
  });
}

export function deleteChatMessage({
  conversationId,
  messageId,
}: {
  conversationId: string;
  messageId: string;
}) {
  return api<ChatMessage>(`/chats/${conversationId}/messages/${messageId}`, {
    method: 'DELETE',
  });
}

export function markChatRead(conversationId: string) {
  return api<void>(`/chats/${conversationId}/read`, { method: 'POST' });
}

export function renameGroupChat({
  conversationId,
  name,
}: {
  conversationId: string;
  name: string;
}) {
  return api<Conversation>(`/chats/${conversationId}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
}

export function addGroupMembers({
  conversationId,
  userIds,
}: {
  conversationId: string;
  userIds: string[];
}) {
  return api<Conversation>(`/chats/${conversationId}/members`, {
    method: 'POST',
    body: JSON.stringify({ userIds }),
  });
}

export function removeGroupMember({
  conversationId,
  userId,
}: {
  conversationId: string;
  userId: string;
}) {
  return api<Conversation>(`/chats/${conversationId}/members/${userId}`, { method: 'DELETE' });
}

export function setGroupRole({
  conversationId,
  userId,
  role,
}: {
  conversationId: string;
  userId: string;
  role: ChatRole;
}) {
  return api<Conversation>(`/chats/${conversationId}/members/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function leaveGroupChat(conversationId: string) {
  return api<{ success: boolean }>(`/chats/${conversationId}/leave`, { method: 'POST' });
}
