'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import UsersIcon from '@/assets/icons/users.svg';
import { useMatchmakingMutations } from '@/components/matchmaking/use-matchmaking';
import { ModePicker } from '@/components/party/mode-picker';
import { PartyDetails } from '@/components/party/party-details';
import { usePartyMutations } from '@/components/party/use-party';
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
  const { create, leave, setMode: setPartyMode } = usePartyMutations(user.id);
  const [soloMode, setSoloMode] = useState<Mode>('ONE_V_ONE');

  const isLeader = !party || party.leaderId === user.id;
  const partyMode = party && setPartyMode.isPending ? setPartyMode.variables : party?.mode;

  function modeControl() {
    if (!party) {
      return <ModePicker value={soloMode} modes={MODES} memberCount={1} onChange={setSoloMode} />;
    }

    if (!isLeader || !partyMode) {
      return <Pill>{modeLabel(party.mode)}</Pill>;
    }

    return (
      <ModePicker
        value={partyMode}
        memberCount={party.members.length}
        onChange={(mode) => setPartyMode.mutate(mode)}
      />
    );
  }

  return (
    <div className="flex animate-fade-in flex-col gap-5 motion-reduce:animate-none">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-brand uppercase">Matchmaking</p>
          <h2 className="text-lg font-semibold tracking-tight">Ranked match</h2>
          <p className="text-sm text-muted">
            {party
              ? 'Your party queues together and stays on one team.'
              : 'Teams are balanced by skill rating.'}
          </p>
        </div>

        {modeControl()}
      </div>

      {party ? <PartyDetails user={user} party={party} mode={partyMode} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
        {party ? (
          <Button
            type="button"
            variant="secondary"
            loading={leave.isPending}
            loadingLabel="Leaving the party"
            onClick={() =>
              leave.mutate(undefined, { onSuccess: () => toast.success('You left the party.') })
            }
          >
            Leave party
          </Button>
        ) : (
          <Button
            type="button"
            variant="secondary"
            loading={create.isPending}
            loadingLabel="Creating a party"
            onClick={() => create.mutate()}
          >
            <UsersIcon aria-hidden className="size-5 text-brand" />
            Play with friends
          </Button>
        )}

        {isLeader ? (
          <Button
            type="button"
            loading={join.isPending}
            loadingLabel="Starting the search"
            onClick={() => join.mutate(party ? undefined : soloMode)}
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
