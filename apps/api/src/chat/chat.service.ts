import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConversationRole, Prisma } from '@matchmaking/db';
import {
  CONVERSATION_INCLUDE,
  directKey,
  MESSAGE_INCLUDE,
  toConversationView,
  toMessageView,
} from './chat-view';
import { CreateGroupDto } from './dto/create-group.dto';
import { FriendsService } from '../friends/friends.service';
import { isUniqueViolation } from '../prisma/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeEvent } from '../realtime/realtime-events';
import { RealtimeService } from '../realtime/realtime.service';

const MESSAGES_PAGE_SIZE = 30;
const GROUP_MAX_MEMBERS = 50;

type Db = Prisma.TransactionClient;

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly friends: FriendsService,
    private readonly realtime: RealtimeService,
  ) {}

  async list(userId: string) {
    const conversations = await this.prisma.conversation.findMany({
      where: { members: { some: { userId } } },
      include: CONVERSATION_INCLUDE,
      orderBy: [
        { lastMessageAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
    });

    const unread = await this.unreadCounts(userId);

    return conversations.map((conversation) =>
      toConversationView(conversation, unread.get(conversation.id) ?? 0),
    );
  }

  async get(userId: string, conversationId: string) {
    await this.membershipOf(userId, conversationId);
    return this.view(userId, conversationId);
  }

  async openDirect(userId: string, otherId: string) {
    if (otherId === userId) {
      throw new BadRequestException('You cannot message yourself.');
    }

    await this.assertFriends(userId, [otherId]);

    const key = directKey(userId, otherId);
    const existing = await this.prisma.conversation.findUnique({
      where: { directKey: key },
      select: { id: true },
    });

    if (existing) {
      return this.view(userId, existing.id);
    }

    try {
      const created = await this.prisma.conversation.create({
        data: {
          type: 'DIRECT',
          directKey: key,
          members: { create: [{ userId }, { userId: otherId }] },
        },
        select: { id: true },
      });

      return this.view(userId, created.id);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;

      const raced = await this.prisma.conversation.findUniqueOrThrow({
        where: { directKey: key },
        select: { id: true },
      });
      return this.view(userId, raced.id);
    }
  }

  async createGroup(userId: string, { name, memberIds }: CreateGroupDto) {
    const others = [...new Set(memberIds)].filter((id) => id !== userId);

    if (others.length === 0) {
      throw new BadRequestException('Add at least one friend to the group.');
    }

    await this.assertFriends(userId, others);

    const created = await this.prisma.conversation.create({
      data: {
        type: 'GROUP',
        name,
        ownerId: userId,
        members: {
          create: [
            { userId, role: 'ADMIN' },
            ...others.map((id) => ({ userId: id })),
          ],
        },
      },
      select: { id: true },
    });

    this.notifyChanged([userId, ...others], created.id);
    return this.view(userId, created.id);
  }

  async messages(userId: string, conversationId: string, cursor?: string) {
    await this.membershipOf(userId, conversationId);

    const messages = await this.prisma.conversationMessage.findMany({
      where: { conversationId },
      include: MESSAGE_INCLUDE,
      orderBy: { id: 'desc' },
      take: MESSAGES_PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const page = messages.slice(0, MESSAGES_PAGE_SIZE);

    return {
      items: page.map(toMessageView),
      nextCursor:
        messages.length > MESSAGES_PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
    };
  }

  async send(
    userId: string,
    conversationId: string,
    body: string,
    replyToId?: string,
  ) {
    const conversation = await this.membershipOf(userId, conversationId);

    if (replyToId) {
      const original = await this.prisma.conversationMessage.findFirst({
        where: { id: replyToId, conversationId },
        select: { id: true },
      });

      if (!original) {
        throw new BadRequestException(
          'The message you are replying to is gone.',
        );
      }
    }

    if (conversation.type === 'DIRECT') {
      const other = conversation.members.find((id) => id !== userId);
      const friendIds = await this.friends.friendIds(userId);

      if (!other || !friendIds.includes(other)) {
        throw new ForbiddenException('You can only message your friends.');
      }
    }

    const message = await this.prisma.$transaction(async (tx) => {
      const created = await tx.conversationMessage.create({
        data: { conversationId, senderId: userId, body, replyToId },
        include: MESSAGE_INCLUDE,
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: created.createdAt },
      });
      await tx.conversationMember.update({
        where: { conversationId_userId: { conversationId, userId } },
        data: { lastReadAt: created.createdAt },
      });

      return created;
    });

    const view = toMessageView(message);
    this.realtime.emitToUsers(
      conversation.members,
      RealtimeEvent.ChatMessage,
      view,
    );

    return view;
  }

  async markRead(userId: string, conversationId: string) {
    const conversation = await this.membershipOf(userId, conversationId);

    const { lastReadAt } = await this.prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
      select: { lastReadAt: true },
    });

    this.realtime.emitToUsers(conversation.members, RealtimeEvent.ChatRead, {
      conversationId,
      userId,
      lastReadAt,
    });
  }

  async editMessage(
    userId: string,
    conversationId: string,
    messageId: string,
    body: string,
  ) {
    const conversation = await this.ownMessage(
      userId,
      conversationId,
      messageId,
    );

    const message = await this.prisma.conversationMessage.update({
      where: { id: messageId },
      data: { body, editedAt: new Date() },
      include: MESSAGE_INCLUDE,
    });

    return this.notifyUpdated(conversation.members, message);
  }

  async deleteMessage(
    userId: string,
    conversationId: string,
    messageId: string,
  ) {
    const conversation = await this.ownMessage(
      userId,
      conversationId,
      messageId,
    );

    const message = await this.prisma.conversationMessage.update({
      where: { id: messageId },
      data: { body: '', deletedAt: new Date() },
      include: MESSAGE_INCLUDE,
    });

    return this.notifyUpdated(conversation.members, message);
  }

  async rename(userId: string, conversationId: string, name: string) {
    const conversation = await this.groupAsAdmin(userId, conversationId);

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { name },
    });

    this.notifyChanged(conversation.members, conversationId);
    return this.view(userId, conversationId);
  }

  async addMembers(userId: string, conversationId: string, userIds: string[]) {
    const conversation = await this.groupAsAdmin(userId, conversationId);
    const added = [...new Set(userIds)].filter(
      (id) => !conversation.members.includes(id),
    );

    if (added.length === 0) {
      throw new BadRequestException('These players are already in the group.');
    }

    if (conversation.members.length + added.length > GROUP_MAX_MEMBERS) {
      throw new BadRequestException(
        `A group can have up to ${GROUP_MAX_MEMBERS} members.`,
      );
    }

    await this.assertFriends(userId, added);

    await this.prisma.conversationMember.createMany({
      data: added.map((id) => ({ conversationId, userId: id })),
      skipDuplicates: true,
    });

    this.notifyChanged([...conversation.members, ...added], conversationId);
    return this.view(userId, conversationId);
  }

  async removeMember(userId: string, conversationId: string, targetId: string) {
    if (targetId === userId) {
      return this.leave(userId, conversationId);
    }

    const conversation = await this.groupAsAdmin(userId, conversationId);
    const target = await this.prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: targetId } },
      select: { role: true },
    });

    if (!target) {
      throw new NotFoundException('This player is not in the group.');
    }

    const isOwner = conversation.ownerId === userId;

    if (
      targetId === conversation.ownerId ||
      (!isOwner && target.role === 'ADMIN')
    ) {
      throw new ForbiddenException('Only the owner can remove an admin.');
    }

    await this.prisma.conversationMember.delete({
      where: { conversationId_userId: { conversationId, userId: targetId } },
    });

    this.notifyChanged(conversation.members, conversationId);
    return this.view(userId, conversationId);
  }

  async setRole(
    userId: string,
    conversationId: string,
    targetId: string,
    role: ConversationRole,
  ) {
    const conversation = await this.membershipOf(userId, conversationId);

    if (conversation.type !== 'GROUP' || conversation.ownerId !== userId) {
      throw new ForbiddenException('Only the group owner can change roles.');
    }

    if (targetId === userId) {
      throw new BadRequestException('You cannot change your own role.');
    }

    if (!conversation.members.includes(targetId)) {
      throw new NotFoundException('This player is not in the group.');
    }

    await this.prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId: targetId } },
      data: { role },
    });

    this.notifyChanged(conversation.members, conversationId);
    return this.view(userId, conversationId);
  }

  async leave(userId: string, conversationId: string) {
    const conversation = await this.membershipOf(userId, conversationId);

    if (conversation.type !== 'GROUP') {
      throw new BadRequestException('You cannot leave a direct conversation.');
    }

    await this.prisma.$transaction((tx) =>
      this.removeFromGroup(tx, conversationId, userId),
    );

    this.notifyChanged(conversation.members, conversationId);
    return { success: true };
  }

  async handleUserDeleted(tx: Db, userId: string) {
    const groups = await tx.conversationMember.findMany({
      where: { userId, conversation: { type: 'GROUP' } },
      select: { conversationId: true },
    });

    for (const { conversationId } of groups) {
      await this.removeFromGroup(tx, conversationId, userId);
    }

    await tx.conversation.deleteMany({
      where: { type: 'DIRECT', members: { some: { userId } } },
    });
  }

  private async removeFromGroup(
    tx: Db,
    conversationId: string,
    userId: string,
  ) {
    const conversation = await tx.conversation.findUniqueOrThrow({
      where: { id: conversationId },
      select: { ownerId: true },
    });

    await tx.conversationMember.delete({
      where: { conversationId_userId: { conversationId, userId } },
    });

    const remaining = await tx.conversationMember.count({
      where: { conversationId },
    });

    if (remaining === 0) {
      await tx.conversation.delete({ where: { id: conversationId } });
      return;
    }

    if (conversation.ownerId !== userId) return;

    const successor = await tx.conversationMember.findFirst({
      where: { conversationId, role: 'ADMIN' },
      orderBy: { joinedAt: 'asc' },
      select: { userId: true },
    });

    await tx.conversation.update({
      where: { id: conversationId },
      data: { ownerId: successor?.userId ?? null },
    });
  }

  private async ownMessage(
    userId: string,
    conversationId: string,
    messageId: string,
  ) {
    const conversation = await this.membershipOf(userId, conversationId);
    const message = await this.prisma.conversationMessage.findFirst({
      where: { id: messageId, conversationId },
      select: { senderId: true, deletedAt: true },
    });

    if (!message || message.deletedAt) {
      throw new NotFoundException('This message is no longer available.');
    }

    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only change your own messages.');
    }

    return conversation;
  }

  private notifyUpdated(
    members: string[],
    message: Parameters<typeof toMessageView>[0],
  ) {
    const view = toMessageView(message);
    this.realtime.emitToUsers(members, RealtimeEvent.ChatMessageUpdated, view);
    return view;
  }

  private async membershipOf(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: {
        type: true,
        ownerId: true,
        members: { select: { userId: true, role: true } },
      },
    });

    const self = conversation?.members.find(
      (member) => member.userId === userId,
    );

    if (!conversation || !self) {
      throw new NotFoundException('This conversation is not available.');
    }

    return {
      type: conversation.type,
      ownerId: conversation.ownerId,
      role: self.role,
      members: conversation.members.map((member) => member.userId),
    };
  }

  private async groupAsAdmin(userId: string, conversationId: string) {
    const conversation = await this.membershipOf(userId, conversationId);

    if (conversation.type !== 'GROUP') {
      throw new BadRequestException('This is not a group chat.');
    }

    if (conversation.ownerId !== userId && conversation.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can manage the group.');
    }

    return conversation;
  }

  private async assertFriends(userId: string, otherIds: string[]) {
    const friendIds = new Set(await this.friends.friendIds(userId));

    if (otherIds.some((id) => !friendIds.has(id))) {
      throw new ForbiddenException('You can only add your friends.');
    }
  }

  private async view(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findUniqueOrThrow({
      where: { id: conversationId },
      include: CONVERSATION_INCLUDE,
    });
    const unread = await this.unreadCounts(userId, conversationId);

    return toConversationView(conversation, unread.get(conversationId) ?? 0);
  }

  private async unreadCounts(userId: string, conversationId?: string) {
    const rows = await this.prisma.$queryRaw<
      { conversationId: string; count: number }[]
    >`
      SELECT msg."conversationId", COUNT(*)::int AS count
      FROM "ConversationMessage" msg
      JOIN "ConversationMember" member
        ON member."conversationId" = msg."conversationId"
      WHERE member."userId" = ${userId}
        AND msg."createdAt" > member."lastReadAt"
        AND msg."senderId" IS DISTINCT FROM ${userId}
        AND msg."deletedAt" IS NULL
        ${conversationId ? Prisma.sql`AND msg."conversationId" = ${conversationId}` : Prisma.empty}
      GROUP BY msg."conversationId"
    `;

    return new Map(rows.map((row) => [row.conversationId, row.count]));
  }

  private notifyChanged(userIds: string[], conversationId: string) {
    this.realtime.emitToUsers(userIds, RealtimeEvent.ChatChanged, {
      conversationId,
    });
  }
}
