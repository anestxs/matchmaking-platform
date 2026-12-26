import type { Prisma } from '@matchmaking/db';
import { FRIEND_USER_SELECT } from '../friends/friend-view';

export const MESSAGE_INCLUDE = {
  sender: { select: FRIEND_USER_SELECT },
  replyTo: {
    select: {
      id: true,
      body: true,
      deletedAt: true,
      sender: { select: FRIEND_USER_SELECT },
    },
  },
} satisfies Prisma.ConversationMessageInclude;

export const CONVERSATION_INCLUDE = {
  members: {
    include: { user: { select: FRIEND_USER_SELECT } },
    orderBy: { joinedAt: 'asc' },
  },
  messages: { include: MESSAGE_INCLUDE, orderBy: { id: 'desc' }, take: 1 },
} satisfies Prisma.ConversationInclude;

type MessageWithSender = Prisma.ConversationMessageGetPayload<{
  include: typeof MESSAGE_INCLUDE;
}>;

type ConversationWithMembers = Prisma.ConversationGetPayload<{
  include: typeof CONVERSATION_INCLUDE;
}>;

export function toMessageView(message: MessageWithSender) {
  return {
    id: message.id,
    conversationId: message.conversationId,
    body: message.deletedAt ? '' : message.body,
    sender: message.sender,
    replyTo: message.replyTo
      ? {
          id: message.replyTo.id,
          body: message.replyTo.deletedAt ? '' : message.replyTo.body,
          deleted: message.replyTo.deletedAt !== null,
          sender: message.replyTo.sender,
        }
      : null,
    editedAt: message.editedAt,
    deletedAt: message.deletedAt,
    createdAt: message.createdAt,
  };
}

export function toConversationView(
  conversation: ConversationWithMembers,
  unreadCount = 0,
) {
  const lastMessage = conversation.messages[0];

  return {
    id: conversation.id,
    type: conversation.type,
    name: conversation.name,
    ownerId: conversation.ownerId,
    members: conversation.members.map(
      ({ user, role, joinedAt, lastReadAt }) => ({
        user,
        role,
        joinedAt,
        lastReadAt,
      }),
    ),
    lastMessage: lastMessage ? toMessageView(lastMessage) : null,
    lastMessageAt: conversation.lastMessageAt,
    unreadCount,
  };
}

export function directKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}
