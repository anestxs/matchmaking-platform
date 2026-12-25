'use client';

import { useState } from 'react';
import { useMatchmakingMutations } from '@/components/matchmaking/use-matchmaking';
import { ModePicker } from '@/components/party/mode-picker';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/pill';
import type { User } from '@/lib/auth-context';
import { type Mode, modeLabel, MODES, type Party } from '@/lib/party';

type QueueStartProps = {
  user: User;
  party: Party | null;
};

export function QueueStart({ user, party }: QueueStartProps) {
  const { join } = useMatchmakingMutations(user.id);
  const [mode, setMode] = useState<Mode>('ONE_V_ONE');

  const isLeader = !party || party.leaderId === user.id;

  return (
    <div className="flex animate-fade-in flex-col gap-5 motion-reduce:animate-none">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Ranked match</h2>
          <p className="text-sm text-muted">
            {party
              ? 'Your party queues together and stays on one team.'
              : 'Teams are balanced by skill rating.'}
          </p>
        </div>

        {party ? (
          <Pill>{modeLabel(party.mode)}</Pill>
        ) : (
          <ModePicker value={mode} modes={MODES} memberCount={1} onChange={setMode} />
        )}
      </div>

      <div className="flex items-center justify-end gap-4">
        {isLeader ? (
          <Button
            type="button"
            loading={join.isPending}
            loadingLabel="Starting the search"
            onClick={() => join.mutate(party ? undefined : mode)}
          >
            Find match
          </Button>
        ) : (
          <p className="text-sm text-muted">Your party leader starts the search.</p>
        )}
      </div>
    </div>
  );
}
