'use client';

import LogInIcon from '@/assets/icons/log-in.svg';
import XIcon from '@/assets/icons/x.svg';
import { FriendRow } from '@/components/friends/friend-row';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { IconButton } from '@/components/ui/icon-button';
import { playerId } from '@/lib/friends';
import type { Tournament } from '@/lib/tournaments';

type TournamentSpectatorsProps = {
  viewerId: string;
  tournament: Tournament;
};

export function TournamentSpectators({ viewerId, tournament }: TournamentSpectatorsProps) {
  const { setRole, cancelInvitation } = useTournamentMutations(viewerId);

  const isCreator = tournament.creatorId === viewerId;
  const editable = isCreator && tournament.status === 'REGISTRATION';
  const spectators = tournament.participants.filter((p) => p.role === 'SPECTATOR');

  if (spectators.length === 0 && tournament.invitations.length === 0) return null;

  return (
    <section aria-label="Spectators and invitations" className="grid gap-5 sm:grid-cols-2">
      {spectators.length > 0 ? (
        <div>
          <p className="text-xs font-semibold tracking-wider text-muted uppercase tabular-nums">
            Spectators · {spectators.length}
          </p>
          <ul className="mt-2 flex flex-col">
            {spectators.map(({ user }) => {
              const self = user.id === viewerId;
              const detail = [
                user.id === tournament.creatorId ? 'Creator' : null,
                self ? 'You' : null,
              ]
                .filter(Boolean)
                .join(', ');

              return (
                <FriendRow key={user.id} user={user} detail={detail || undefined}>
                  {editable ? (
                    <IconButton
                      label={self ? 'Join a team yourself' : `Move ${playerId(user)} to a team`}
                      tone="brand"
                      disabled={setRole.isPending && setRole.variables.userId === user.id}
                      onClick={() =>
                        setRole.mutate({
                          tournamentId: tournament.id,
                          userId: user.id,
                          role: 'PLAYER',
                        })
                      }
                    >
                      <LogInIcon aria-hidden className="size-4" />
                    </IconButton>
                  ) : null}
                </FriendRow>
              );
            })}
          </ul>
        </div>
      ) : null}

      {tournament.invitations.length > 0 ? (
        <div>
          <p className="text-xs font-semibold tracking-wider text-muted uppercase tabular-nums">
            Invited · {tournament.invitations.length}
          </p>
          <ul className="mt-2 flex flex-col">
            {tournament.invitations.map((invitation) => (
              <FriendRow key={invitation.id} user={invitation.user} detail="Invited" muted>
                {editable ? (
                  <IconButton
                    label={`Cancel the invitation for ${playerId(invitation.user)}`}
                    tone="danger"
                    disabled={
                      cancelInvitation.isPending &&
                      cancelInvitation.variables.invitationId === invitation.id
                    }
                    onClick={() =>
                      cancelInvitation.mutate({
                        tournamentId: tournament.id,
                        invitationId: invitation.id,
                      })
                    }
                  >
                    <XIcon aria-hidden className="size-4" />
                  </IconButton>
                ) : null}
              </FriendRow>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
