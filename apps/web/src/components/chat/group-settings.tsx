'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import LogOutIcon from '@/assets/icons/log-out.svg';
import { useChatDrawer } from '@/components/chat/chat-drawer-context';
import { FriendPicker } from '@/components/chat/friend-picker';
import { GroupMemberRow } from '@/components/chat/group-member-row';
import { GroupRenameForm } from '@/components/chat/group-rename-form';
import { useChatMutations } from '@/components/chat/use-chat';
import { useFriends } from '@/components/friends/use-friends';
import { StatsHeading } from '@/components/stats/stats-heading';
import { Button } from '@/components/ui/button';
import { Collapse } from '@/components/ui/collapse';
import { canManageGroup, type Conversation } from '@/lib/chat';

type GroupSettingsProps = {
  userId: string;
  conversation: Conversation;
};

export function GroupSettings({ userId, conversation }: GroupSettingsProps) {
  const [picked, setPicked] = useState<string[]>([]);
  const { data } = useFriends(userId);
  const { addMembers, leave } = useChatMutations(userId);
  const { show } = useChatDrawer();
  const canManage = canManageGroup(conversation, userId);

  const memberIds = new Set(conversation.members.map((member) => member.user.id));
  const invitable = (data?.friends ?? []).filter((entry) => !memberIds.has(entry.user.id));

  function toggle(id: string) {
    setPicked((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  }

  function addPicked() {
    addMembers.mutate(
      { conversationId: conversation.id, userIds: picked },
      {
        onSuccess: () => {
          setPicked([]);
          toast.success(picked.length === 1 ? 'Member added.' : `${picked.length} members added.`);
        },
      },
    );
  }

  function leaveGroup() {
    leave.mutate(conversation.id, {
      onSuccess: () => {
        show({ kind: 'list' });
        toast.success(`You left ${conversation.name ?? 'the group'}.`);
      },
    });
  }

  return (
    <div className="flex flex-col gap-8">
      {canManage ? <GroupRenameForm userId={userId} conversation={conversation} /> : null}

      <section>
        <StatsHeading>Members · {conversation.members.length}</StatsHeading>
        <ul className="-mx-2 flex flex-col">
          {conversation.members.map((member) => (
            <GroupMemberRow
              key={member.user.id}
              userId={userId}
              conversation={conversation}
              member={member}
              canManage={canManage}
            />
          ))}
        </ul>
      </section>

      {canManage ? (
        <section className="flex flex-col">
          <StatsHeading>Add friends</StatsHeading>
          <FriendPicker
            friends={invitable}
            selected={picked}
            onToggle={toggle}
            emptyText="All your friends are already here."
          />
          <Collapse open={picked.length > 0}>
            <div className="mt-3 flex flex-col">
              <Button
                type="button"
                loading={addMembers.isPending}
                loadingLabel="Adding members"
                onClick={addPicked}
              >
                Add {Math.max(picked.length, 1)} to the group
              </Button>
            </div>
          </Collapse>
        </section>
      ) : null}

      <Button
        type="button"
        variant="danger"
        loading={leave.isPending}
        loadingLabel="Leaving the group"
        onClick={leaveGroup}
      >
        <LogOutIcon aria-hidden className="size-4.5" />
        Leave group
      </Button>
    </div>
  );
}
