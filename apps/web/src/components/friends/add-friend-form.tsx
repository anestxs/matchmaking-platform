'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import UserPlusIcon from '@/assets/icons/user-plus.svg';
import { useFriendMutations } from '@/components/friends/use-friends';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { PLAYER_ID_PATTERN } from '@/lib/friends';

const AddFriendSchema = z.object({
  playerId: z.string().trim().regex(PLAYER_ID_PATTERN, 'Use the format nickname#1234.'),
});

type AddFriendValues = z.infer<typeof AddFriendSchema>;

type AddFriendFormProps = {
  userId: string;
  autoFocus?: boolean;
};

export function AddFriendForm({ userId, autoFocus = false }: AddFriendFormProps) {
  const { send } = useFriendMutations(userId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddFriendValues>({
    resolver: zodResolver(AddFriendSchema),
    defaultValues: { playerId: '' },
  });

  function onSubmit({ playerId }: AddFriendValues) {
    send.mutate(playerId, {
      onSuccess: ({ status }) => {
        toast.success(
          status === 'accepted'
            ? `You and ${playerId} are now friends.`
            : `Friend request sent to ${playerId}.`,
        );
        reset();
      },
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <TextField
        label="Add a friend"
        placeholder="nickname#1234"
        autoComplete="off"
        spellCheck={false}
        data-autofocus={autoFocus || undefined}
        error={errors.playerId?.message}
        trailing={
          <Button type="submit" loading={send.isPending} loadingLabel="Sending friend request">
            <UserPlusIcon aria-hidden className="size-4.5" />
            <span className="sr-only">Send friend request</span>
          </Button>
        }
        {...register('playerId')}
      />
    </form>
  );
}
