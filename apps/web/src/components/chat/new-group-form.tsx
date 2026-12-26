'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import z from 'zod';
import { useChatDrawer } from '@/components/chat/chat-drawer-context';
import { FriendPicker } from '@/components/chat/friend-picker';
import { useChatMutations } from '@/components/chat/use-chat';
import { useFriends } from '@/components/friends/use-friends';
import { StatsHeading } from '@/components/stats/stats-heading';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { GROUP_NAME_MAX_LENGTH } from '@/lib/chat';

const GroupNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the group a name.')
    .max(GROUP_NAME_MAX_LENGTH, `Keep it under ${GROUP_NAME_MAX_LENGTH} characters.`),
});

type GroupNameValues = z.infer<typeof GroupNameSchema>;

export function NewGroupForm({ userId }: { userId: string }) {
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const { data } = useFriends(userId);
  const { createGroup } = useChatMutations(userId);
  const { show } = useChatDrawer();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GroupNameValues>({
    resolver: zodResolver(GroupNameSchema),
    defaultValues: { name: '' },
  });

  function toggle(id: string) {
    setMemberIds((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  }

  function onSubmit({ name }: GroupNameValues) {
    createGroup.mutate(
      { name, memberIds },
      { onSuccess: (conversation) => show({ kind: 'thread', conversationId: conversation.id }) },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <TextField
        label="Group name"
        placeholder="Friday squad"
        autoComplete="off"
        maxLength={GROUP_NAME_MAX_LENGTH}
        data-autofocus
        error={errors.name?.message}
        {...register('name')}
      />

      <section>
        <StatsHeading>Members · {memberIds.length} selected</StatsHeading>
        <FriendPicker
          friends={data?.friends ?? []}
          selected={memberIds}
          onToggle={toggle}
          emptyText="Add some friends first to start a group."
        />
      </section>

      <Button
        type="submit"
        disabled={memberIds.length === 0}
        loading={createGroup.isPending}
        loadingLabel="Creating the group"
      >
        Create group
      </Button>
    </form>
  );
}
