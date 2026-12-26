'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import CheckIcon from '@/assets/icons/check.svg';
import { useChatMutations } from '@/components/chat/use-chat';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { type Conversation, GROUP_NAME_MAX_LENGTH } from '@/lib/chat';

const RenameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the group a name.')
    .max(GROUP_NAME_MAX_LENGTH, `Keep it under ${GROUP_NAME_MAX_LENGTH} characters.`),
});

type RenameValues = z.infer<typeof RenameSchema>;

type GroupRenameFormProps = {
  userId: string;
  conversation: Conversation;
};

export function GroupRenameForm({ userId, conversation }: GroupRenameFormProps) {
  const { rename } = useChatMutations(userId);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<RenameValues>({
    resolver: zodResolver(RenameSchema),
    defaultValues: { name: conversation.name ?? '' },
  });

  function onSubmit({ name }: RenameValues) {
    rename.mutate(
      { conversationId: conversation.id, name },
      {
        onSuccess: (updated) => {
          reset({ name: updated.name ?? '' });
          toast.success('Group renamed.');
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <TextField
        label="Group name"
        autoComplete="off"
        maxLength={GROUP_NAME_MAX_LENGTH}
        error={errors.name?.message}
        trailing={
          <Button
            type="submit"
            disabled={!isDirty}
            loading={rename.isPending}
            loadingLabel="Saving the group name"
          >
            <CheckIcon aria-hidden className="size-4.5" />
            <span className="sr-only">Save group name</span>
          </Button>
        }
        {...register('name')}
      />
    </form>
  );
}
