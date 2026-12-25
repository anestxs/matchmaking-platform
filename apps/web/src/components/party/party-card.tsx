'use client';

import { PartyDetails } from '@/components/party/party-details';
import { PartyEmpty } from '@/components/party/party-empty';
import { useParty } from '@/components/party/use-party';
import { AutoHeight } from '@/components/ui/auto-height';
import { Loader } from '@/components/ui/loader';
import type { User } from '@/lib/auth-context';

export function PartyCard({ user }: { user: User }) {
  const { data, isPending } = useParty(user.id);
  const party = data?.party;

  return (
    <div className="w-full rounded-2xl border border-border bg-surface p-6 text-left shadow-2xl shadow-brand/10">
      <AutoHeight>
        {isPending ? (
          <Loader size={28} label="Loading your party" className="justify-center py-6" />
        ) : party ? (
          <PartyDetails key={party.id} user={user} party={party} />
        ) : (
          <PartyEmpty userId={user.id} />
        )}
      </AutoHeight>
    </div>
  );
}
