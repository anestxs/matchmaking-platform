'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';
import { ModePicker } from '@/components/party/mode-picker';
import { TournamentSizePicker } from '@/components/tournaments/tournament-size-picker';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { type Mode, MODES } from '@/lib/party';

const CreateTournamentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Use at least 3 characters.')
    .max(50, 'Use at most 50 characters.'),
});

type CreateTournamentValues = z.infer<typeof CreateTournamentSchema>;

export function CreateTournamentForm({ userId }: { userId: string }) {
  const { create } = useTournamentMutations(userId);
  const [mode, setMode] = useState<Mode>('TWO_V_TWO');
  const [maxEntries, setMaxEntries] = useState(4);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateTournamentValues>({
    resolver: zodResolver(CreateTournamentSchema),
    defaultValues: { name: '' },
  });

  function onSubmit({ name }: CreateTournamentValues) {
    create.mutate(
      { name, mode, maxEntries },
      { onSuccess: () => toast.success('Tournament created. Share the code to let players in.') },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Tournament name"
        placeholder="Friday night cup"
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Mode</span>
          <ModePicker value={mode} modes={MODES} memberCount={1} onChange={setMode} />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Teams</span>
          <TournamentSizePicker value={maxEntries} onChange={setMaxEntries} />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={create.isPending} loadingLabel="Creating the tournament">
          Create tournament
        </Button>
      </div>
    </form>
  );
}
