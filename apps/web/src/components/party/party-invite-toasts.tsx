'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PartyInviteToast } from '@/components/party/party-invite-toast';
import { useParty, usePartyMutations } from '@/components/party/use-party';
import type { User } from '@/lib/auth-context';
import { type FriendUser, playerId } from '@/lib/friends';
import {
  type IncomingPartyInvitation,
  type PartyInviteDeclined,
  type PartyJoinDeclined,
  type PartyJoinRequest,
  partyQueryKey,
} from '@/lib/party';
import { RealtimeEvent } from '@/lib/realtime';
import { useRealtimeEvent } from '@/lib/realtime-provider';

const PROMPT_TOAST_MS = 30_000;

const inviteToastId = (id: string) => `party-invite-${id}`;
const joinRequestToastId = (id: string) => `party-join-request-${id}`;

type PromptToast = {
  id: string;
  user: FriendUser;
  message: string;
  onAccept: () => void;
  onDecline: () => void;
};

export function PartyInviteToasts({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const { data } = useParty(user.id);
  const { accept, decline, acceptJoinRequest, declineJoinRequest } = usePartyMutations(user.id);
  const shown = useRef(new Set<string>());

  const refetch = () => queryClient.invalidateQueries({ queryKey: partyQueryKey(user.id) });

  function showPrompt({ id, user: from, message, onAccept, onDecline }: PromptToast) {
    shown.current.add(id);
    toast.custom(
      () => (
        <PartyInviteToast
          user={from}
          message={message}
          onAccept={() => {
            toast.dismiss(id);
            onAccept();
          }}
          onDecline={() => {
            toast.dismiss(id);
            onDecline();
          }}
        />
      ),
      { id, duration: PROMPT_TOAST_MS, unstyled: true },
    );
  }

  useRealtimeEvent('connect', refetch);
  useRealtimeEvent(RealtimeEvent.PartyChanged, refetch);
  useRealtimeEvent(RealtimeEvent.FriendsChanged, refetch);

  useRealtimeEvent<IncomingPartyInvitation>(RealtimeEvent.PartyInvited, (invitation) => {
    const inviter = playerId(invitation.inviter);

    showPrompt({
      id: inviteToastId(invitation.id),
      user: invitation.inviter,
      message: `${inviter} invited you to their party`,
      onAccept: () =>
        accept.mutate(invitation.id, {
          onSuccess: () => toast.success(`You joined ${inviter}'s party.`),
        }),
      onDecline: () => decline.mutate(invitation.id),
    });
  });

  useRealtimeEvent<PartyJoinRequest>(RealtimeEvent.PartyJoinRequested, (request) => {
    const requester = playerId(request.user);

    showPrompt({
      id: joinRequestToastId(request.id),
      user: request.user,
      message: `${requester} wants to join your party`,
      onAccept: () =>
        acceptJoinRequest.mutate(request.id, {
          onSuccess: () => toast.success(`${requester} joined your party.`),
        }),
      onDecline: () => declineJoinRequest.mutate(request.id),
    });
  });

  useRealtimeEvent<PartyJoinDeclined>(RealtimeEvent.PartyJoinDeclined, ({ leader }) => {
    toast(`${playerId(leader)} declined your request to join their party.`);
  });

  useRealtimeEvent<PartyInviteDeclined>(RealtimeEvent.PartyInviteDeclined, ({ invitee }) => {
    toast(`${playerId(invitee)} declined your party invite.`);
  });

  const activeIds =
    data &&
    [
      ...data.invitations.map((invitation) => inviteToastId(invitation.id)),
      ...(data.party?.joinRequests ?? []).map((request) => joinRequestToastId(request.id)),
    ].join(',');

  useEffect(() => {
    if (activeIds === undefined) return;

    const active = new Set(activeIds.split(','));
    for (const id of shown.current) {
      if (!active.has(id)) {
        toast.dismiss(id);
        shown.current.delete(id);
      }
    }
  }, [activeIds]);

  return null;
}
