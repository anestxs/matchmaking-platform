'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import UserPlusIcon from '@/assets/icons/user-plus.svg';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { PLAYER_ID_PATTERN } from '@/lib/friends';

const InviteSchema = z.object({
  playerId: z.string().trim().regex(PLAYER_ID_PATTERN, 'Use the format nickname#1234.'),
});

type InviteValues = z.infer<typeof InviteSchema>;

type InviteToTournamentFormProps = {
  userId: string;
  tournamentId: string;
};

export function InviteToTournamentForm({ userId, tournamentId }: InviteToTournamentFormProps) {
  const { invite } = useTournamentMutations(userId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteValues>({
    resolver: zodResolver(InviteSchema),
    defaultValues: { playerId: '' },
  });

  function onSubmit({ playerId }: InviteValues) {
    const [nickname, tag] = playerId.split('#');

    invite.mutate(
      { tournamentId, nickname, tag },
      {
        onSuccess: () => {
          toast.success(`Invited ${playerId}.`);
          reset();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <TextField
        label="Invite a player"
        placeholder="nickname#1234"
        autoComplete="off"
        spellCheck={false}
        error={errors.playerId?.message}
        trailing={
          <Button type="submit" loading={invite.isPending} loadingLabel="Sending the invitation">
            <UserPlusIcon aria-hidden className="size-4.5" />
            <span className="sr-only">Send invitation</span>
          </Button>
        }
        {...register('playerId')}
      />
    </form>
  );
}
