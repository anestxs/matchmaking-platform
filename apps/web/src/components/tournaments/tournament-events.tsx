'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useDashboardViewContext } from '@/components/home/dashboard-view-context';
import { useRefreshMatchmaking } from '@/components/matchmaking/use-matchmaking';
import { PartyInviteToast } from '@/components/party/party-invite-toast';
import {
  useRefreshTournaments,
  useTournamentInvitations,
  useTournamentMutations,
} from '@/components/tournaments/use-tournaments';
import type { User } from '@/lib/auth-context';
import { playerId } from '@/lib/friends';
import { RealtimeEvent } from '@/lib/realtime';
import { useRealtimeEvent } from '@/lib/realtime-provider';
import type {
  IncomingTournamentInvitation,
  TournamentCancelled,
  TournamentInviteDeclined,
} from '@/lib/tournaments';

const PROMPT_TOAST_MS = 30_000;

const inviteToastId = (id: string) => `tournament-invite-${id}`;

export function TournamentEvents({ user }: { user: User }) {
  const refresh = useRefreshTournaments(user.id);
  const refreshMatchmaking = useRefreshMatchmaking(user.id);
  const { data: invitations } = useTournamentInvitations(user.id);
  const { accept, decline } = useTournamentMutations(user.id);
  const { choose } = useDashboardViewContext();
  const shown = useRef(new Set<string>());

  useRealtimeEvent('connect', refresh);
  useRealtimeEvent(RealtimeEvent.TournamentChanged, () => {
    void refresh();
    void refreshMatchmaking();
  });

  useRealtimeEvent(RealtimeEvent.TournamentInvited, refresh);

  useRealtimeEvent<TournamentInviteDeclined>(
    RealtimeEvent.TournamentInviteDeclined,
    ({ user: invitee, tournamentName }) => {
      toast(`${playerId(invitee)} declined your invitation to ${tournamentName}.`);
    },
  );

  useRealtimeEvent<TournamentCancelled>(RealtimeEvent.TournamentCancelled, ({ tournamentName }) => {
    toast(`${tournamentName} was cancelled by its creator.`);
  });

  function showPrompt(invitation: IncomingTournamentInvitation) {
    const id = inviteToastId(invitation.id);
    const name = invitation.tournament.name;
    shown.current.add(id);

    toast.custom(
      () => (
        <PartyInviteToast
          user={invitation.inviter}
          message={`${playerId(invitation.inviter)} invited you to ${name}`}
          onAccept={() => {
            toast.dismiss(id);
            accept.mutate(invitation.id, {
              onSuccess: () => {
                choose('tournaments');
                toast.success(`You joined ${name}.`);
              },
            });
          }}
          onDecline={() => {
            toast.dismiss(id);
            decline.mutate(invitation.id);
          }}
        />
      ),
      { id, duration: PROMPT_TOAST_MS, unstyled: true },
    );
  }

  useEffect(() => {
    if (!invitations) return;

    const active = new Set(invitations.map((invitation) => inviteToastId(invitation.id)));
    for (const id of shown.current) {
      if (!active.has(id)) {
        toast.dismiss(id);
        shown.current.delete(id);
      }
    }
    for (const invitation of invitations) {
      if (!shown.current.has(inviteToastId(invitation.id))) showPrompt(invitation);
    }
  });

  return null;
}
