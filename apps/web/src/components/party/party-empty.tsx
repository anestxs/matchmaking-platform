'use client';

import { usePartyMutations } from '@/components/party/use-party';
import { Button } from '@/components/ui/button';

export function PartyEmpty({ userId }: { userId: string }) {
  const { create } = usePartyMutations(userId);

  return (
    <div className="flex animate-fade-in flex-wrap items-center justify-between gap-4 motion-reduce:animate-none">
      <div>
        <p className="font-semibold">Play with friends</p>
        <p className="mt-1 text-sm text-muted">
          Create a party and invite friends to queue together.
        </p>
      </div>
      <Button
        type="button"
        loading={create.isPending}
        loadingLabel="Creating a party"
        onClick={() => create.mutate()}
      >
        Create party
      </Button>
    </div>
  );
}
