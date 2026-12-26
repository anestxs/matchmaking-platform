'use client';

import { toast } from 'sonner';
import CheckIcon from '@/assets/icons/check.svg';
import XIcon from '@/assets/icons/x.svg';
import { FriendRow } from '@/components/friends/friend-row';
import {
  useTournamentInvitations,
  useTournamentMutations,
} from '@/components/tournaments/use-tournaments';
import { IconButton } from '@/components/ui/icon-button';
import { playerId } from '@/lib/friends';
import { modeLabel } from '@/lib/party';

export function IncomingTournamentInvitations({ userId }: { userId: string }) {
  const { data: invitations = [] } = useTournamentInvitations(userId);
  const { accept, decline } = useTournamentMutations(userId);

  if (invitations.length === 0) return null;

  return (
    <section
      aria-label="Tournament invitations"
      className="animate-fade-in motion-reduce:animate-none"
    >
      <p className="text-xs font-semibold tracking-wider text-muted uppercase">Invitations</p>

      <ul className="mt-2 flex flex-col">
        {invitations.map((invitation) => {
          const busy =
            (accept.isPending && accept.variables === invitation.id) ||
            (decline.isPending && decline.variables === invitation.id);

          return (
            <FriendRow
              key={invitation.id}
              user={invitation.inviter}
              detail={`${invitation.tournament.name} · ${modeLabel(invitation.tournament.mode)}`}
            >
              <IconButton
                label={`Join ${invitation.tournament.name}`}
                tone="brand"
                disabled={busy}
                onClick={() =>
                  accept.mutate(invitation.id, {
                    onSuccess: () => toast.success(`You joined ${invitation.tournament.name}.`),
                  })
                }
              >
                <CheckIcon aria-hidden className="size-4" />
              </IconButton>
              <IconButton
                label={`Decline the invitation from ${playerId(invitation.inviter)}`}
                tone="danger"
                disabled={busy}
                onClick={() => decline.mutate(invitation.id)}
              >
                <XIcon aria-hidden className="size-4" />
              </IconButton>
            </FriendRow>
          );
        })}
      </ul>
    </section>
  );
}
