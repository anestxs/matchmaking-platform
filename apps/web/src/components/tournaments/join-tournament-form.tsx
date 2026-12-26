'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import LogInIcon from '@/assets/icons/log-in.svg';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { ENTRY_CODE_PATTERN } from '@/lib/tournaments';

const JoinTournamentSchema = z.object({
  code: z.string().trim().regex(ENTRY_CODE_PATTERN, 'The code has 8 digits.'),
});

type JoinTournamentValues = z.infer<typeof JoinTournamentSchema>;

export function JoinTournamentForm({ userId }: { userId: string }) {
  const { join } = useTournamentMutations(userId);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<JoinTournamentValues>({
    resolver: zodResolver(JoinTournamentSchema),
    defaultValues: { code: '' },
  });

  function onSubmit({ code }: JoinTournamentValues) {
    join.mutate(code, {
      onSuccess: (tournament) => toast.success(`You joined ${tournament.name}.`),
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <TextField
        label="Join with a code"
        placeholder="12345678"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        error={errors.code?.message}
        trailing={
          <Button type="submit" loading={join.isPending} loadingLabel="Joining the tournament">
            <LogInIcon aria-hidden className="size-4.5" />
            <span className="sr-only">Join tournament</span>
          </Button>
        }
        {...register('code')}
      />
    </form>
  );
}
