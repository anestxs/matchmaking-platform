'use client';

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  addGroupMembers,
  type ChatMessage,
  type ChatReadEvent,
  chatsQueryKey,
  type Conversation,
  createGroupChat,
  deleteChatMessage,
  editChatMessage,
  fetchChats,
  fetchMessages,
  leaveGroupChat,
  markChatRead,
  type MessagePage,
  messagesQueryKey,
  openDirectChat,
  removeGroupMember,
  renameGroupChat,
  sendChatMessage,
  setGroupRole,
} from '@/lib/chat';
import { errorMessage } from '@/lib/error-message';
import type { FriendUser } from '@/lib/friends';

type MessagesData = InfiniteData<MessagePage, string | null>;

export function useChats(userId: string) {
  return useQuery({ queryKey: chatsQueryKey(userId), queryFn: fetchChats });
}

export function useUnreadChats(userId: string) {
  const { data } = useChats(userId);
  return data?.reduce((total, conversation) => total + conversation.unreadCount, 0) ?? 0;
}

export function useMessages(conversationId: string) {
  return useInfiniteQuery({
    queryKey: messagesQueryKey(conversationId),
    queryFn: ({ pageParam }) => fetchMessages(conversationId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useChatCache(userId: string) {
  const queryClient = useQueryClient();
  const listKey = chatsQueryKey(userId);

  const updateList = (update: (list: Conversation[]) => Conversation[]) =>
    queryClient.setQueryData<Conversation[]>(listKey, (list) => (list ? update(list) : list));

  const updateMessages = (
    conversationId: string,
    update: (items: ChatMessage[], pageIndex: number) => ChatMessage[],
  ) =>
    queryClient.setQueryData<MessagesData>(messagesQueryKey(conversationId), (data) =>
      data
        ? {
            ...data,
            pages: data.pages.map((page, index) => ({ ...page, items: update(page.items, index) })),
          }
        : data,
    );

  const hasMessage = (conversationId: string, messageId: string) =>
    queryClient
      .getQueryData<MessagesData>(messagesQueryKey(conversationId))
      ?.pages.some((page) => page.items.some((item) => item.id === messageId)) ?? false;

  return {
    refreshList: () => queryClient.invalidateQueries({ queryKey: listKey }),

    upsert: (conversation: Conversation) =>
      queryClient.setQueryData<Conversation[]>(listKey, (list) =>
        list?.some((entry) => entry.id === conversation.id)
          ? list.map((entry) => (entry.id === conversation.id ? conversation : entry))
          : [conversation, ...(list ?? [])],
      ),

    remove: (conversationId: string) =>
      updateList((list) => list.filter((entry) => entry.id !== conversationId)),

    clearUnread: (conversationId: string) =>
      updateList((list) =>
        list.map((entry) => (entry.id === conversationId ? { ...entry, unreadCount: 0 } : entry)),
      ),

    insertLocal: (message: ChatMessage) =>
      updateMessages(message.conversationId, (items, index) =>
        index === 0 ? [message, ...items] : items,
      ),

    setDelivery: (message: ChatMessage, delivery: ChatMessage['delivery']) =>
      updateMessages(message.conversationId, (items) =>
        items.map((item) => (item.id === message.id ? { ...item, delivery } : item)),
      ),

    confirmLocal: (localId: string, message: ChatMessage) => {
      const known = hasMessage(message.conversationId, message.id);
      updateMessages(message.conversationId, (items) =>
        known
          ? items.filter((item) => item.id !== localId)
          : items.map((item) => (item.id === localId ? message : item)),
      );
    },

    addMessage: (message: ChatMessage, unread: boolean) => {
      if (!hasMessage(message.conversationId, message.id)) {
        updateMessages(message.conversationId, (items, index) =>
          index === 0 ? [message, ...items] : items,
        );
      }

      const list = queryClient.getQueryData<Conversation[]>(listKey);
      const current = list?.find((entry) => entry.id === message.conversationId);

      if (!list || !current) {
        void queryClient.invalidateQueries({ queryKey: listKey });
        return;
      }

      queryClient.setQueryData<Conversation[]>(listKey, [
        {
          ...current,
          lastMessage: message,
          lastMessageAt: message.createdAt,
          unreadCount: unread ? current.unreadCount + 1 : current.unreadCount,
          members: current.members.map((member) =>
            member.user.id === message.sender?.id
              ? { ...member, lastReadAt: message.createdAt }
              : member,
          ),
        },
        ...list.filter((entry) => entry.id !== message.conversationId),
      ]);
    },

    patchMessage: (message: ChatMessage) => {
      updateMessages(message.conversationId, (items) =>
        items.map((item) =>
          item.id === message.id
            ? message
            : item.replyTo?.id === message.id
              ? {
                  ...item,
                  replyTo: {
                    ...item.replyTo,
                    body: message.body,
                    deleted: message.deletedAt !== null,
                  },
                }
              : item,
        ),
      );
      updateList((list) =>
        list.map((entry) =>
          entry.lastMessage?.id === message.id ? { ...entry, lastMessage: message } : entry,
        ),
      );
    },

    applyRead: ({ conversationId, userId: readerId, lastReadAt }: ChatReadEvent) =>
      updateList((list) =>
        list.map((entry) =>
          entry.id === conversationId
            ? {
                ...entry,
                members: entry.members.map((member) =>
                  member.user.id === readerId ? { ...member, lastReadAt } : member,
                ),
              }
            : entry,
        ),
      ),
  };
}

export function useSendMessage(userId: string, me: FriendUser) {
  const cache = useChatCache(userId);
  const send = useMutation({ mutationFn: sendChatMessage });

  function deliver(local: ChatMessage) {
    send
      .mutateAsync({
        conversationId: local.conversationId,
        body: local.body,
        replyToId: local.replyTo?.id,
      })
      .then(
        (message) => {
          cache.confirmLocal(local.id, message);
          cache.addMessage(message, false);
        },
        () => cache.setDelivery(local, 'failed'),
      );
  }

  return {
    send: (conversationId: string, body: string, replyTo: ChatMessage | null) => {
      const local: ChatMessage = {
        id: `local-${crypto.randomUUID()}`,
        conversationId,
        body,
        sender: me,
        replyTo: replyTo
          ? {
              id: replyTo.id,
              body: replyTo.body,
              deleted: replyTo.deletedAt !== null,
              sender: replyTo.sender,
            }
          : null,
        editedAt: null,
        deletedAt: null,
        createdAt: new Date().toISOString(),
        delivery: 'sending',
      };

      cache.insertLocal(local);
      deliver(local);
    },
    retry: (local: ChatMessage) => {
      cache.setDelivery(local, 'sending');
      deliver(local);
    },
  };
}

export function useChatMutations(userId: string) {
  const cache = useChatCache(userId);
  const onError = (cause: unknown) => toast.error(errorMessage(cause));

  return {
    openDirect: useMutation({ mutationFn: openDirectChat, onError, onSuccess: cache.upsert }),
    createGroup: useMutation({ mutationFn: createGroupChat, onError, onSuccess: cache.upsert }),
    editMessage: useMutation({
      mutationFn: editChatMessage,
      onError,
      onSuccess: cache.patchMessage,
    }),
    deleteMessage: useMutation({
      mutationFn: deleteChatMessage,
      onError,
      onSuccess: cache.patchMessage,
    }),
    markRead: useMutation({
      mutationFn: markChatRead,
      onMutate: cache.clearUnread,
    }),
    rename: useMutation({ mutationFn: renameGroupChat, onError, onSuccess: cache.upsert }),
    addMembers: useMutation({ mutationFn: addGroupMembers, onError, onSuccess: cache.upsert }),
    removeMember: useMutation({ mutationFn: removeGroupMember, onError, onSuccess: cache.upsert }),
    setRole: useMutation({ mutationFn: setGroupRole, onError, onSuccess: cache.upsert }),
    leave: useMutation({
      mutationFn: leaveGroupChat,
      onError,
      onSuccess: (_, conversationId) => cache.remove(conversationId),
    }),
  };
}
