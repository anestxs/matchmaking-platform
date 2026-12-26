'use client';

import CrownIcon from '@/assets/icons/crown.svg';
import XIcon from '@/assets/icons/x.svg';
import { useChatMutations } from '@/components/chat/use-chat';
import { FriendRow } from '@/components/friends/friend-row';
import { IconButton } from '@/components/ui/icon-button';
import type { ChatMember, Conversation } from '@/lib/chat';
import { playerId } from '@/lib/friends';

type GroupMemberRowProps = {
  userId: string;
  conversation: Conversation;
  member: ChatMember;
  canManage: boolean;
};

export function GroupMemberRow({ userId, conversation, member, canManage }: GroupMemberRowProps) {
  const { removeMember, setRole } = useChatMutations(userId);
  const { user, role } = member;
  const id = playerId(user);

  const isSelf = user.id === userId;
  const isOwner = user.id === conversation.ownerId;
  const viewerIsOwner = userId === conversation.ownerId;
  const canRemove = canManage && !isSelf && !isOwner && (viewerIsOwner || role !== 'ADMIN');
  const canPromote = viewerIsOwner && !isSelf;
  const busy =
    (removeMember.isPending && removeMember.variables.userId === user.id) ||
    (setRole.isPending && setRole.variables.userId === user.id);

  const detail = isOwner ? 'Owner' : role === 'ADMIN' ? 'Admin' : isSelf ? 'You' : undefined;

  return (
    <FriendRow user={user} detail={detail}>
      {canPromote ? (
        <IconButton
          label={role === 'ADMIN' ? `Remove admin rights from ${id}` : `Make ${id} an admin`}
          tone="brand"
          aria-pressed={role === 'ADMIN'}
          disabled={busy}
          onClick={() =>
            setRole.mutate({
              conversationId: conversation.id,
              userId: user.id,
              role: role === 'ADMIN' ? 'MEMBER' : 'ADMIN',
            })
          }
        >
          <CrownIcon aria-hidden className={role === 'ADMIN' ? 'size-4 text-brand' : 'size-4'} />
        </IconButton>
      ) : null}
      {canRemove ? (
        <IconButton
          label={`Remove ${id} from the group`}
          tone="danger"
          disabled={busy}
          onClick={() => removeMember.mutate({ conversationId: conversation.id, userId: user.id })}
        >
          <XIcon aria-hidden className="size-4" />
        </IconButton>
      ) : null}
    </FriendRow>
  );
}
