'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/error-message';
import {
  acceptJoinRequest,
  acceptPartyInvitation,
  cancelJoinRequest,
  createParty,
  cancelPartyInvitation,
  declineJoinRequest,
  declinePartyInvitation,
  fetchParty,
  inviteToParty,
  kickFromParty,
  leaveParty,
  partyQueryKey,
  requestToJoinParty,
  setPartyMode,
  transferPartyLeadership,
} from '@/lib/party';

export function useParty(userId: string) {
  return useQuery({ queryKey: partyQueryKey(userId), queryFn: fetchParty });
}

export function usePartyMutations(userId: string) {
  const queryClient = useQueryClient();
  const onSettled = () => queryClient.invalidateQueries({ queryKey: partyQueryKey(userId) });
  const onError = (cause: unknown) => toast.error(errorMessage(cause));
  const options = { onError, onSettled };

  return {
    create: useMutation({ mutationFn: createParty, ...options }),
    invite: useMutation({ mutationFn: inviteToParty, ...options }),
    accept: useMutation({ mutationFn: acceptPartyInvitation, ...options }),
    decline: useMutation({ mutationFn: declinePartyInvitation, ...options }),
    cancel: useMutation({ mutationFn: cancelPartyInvitation, ...options }),
    requestToJoin: useMutation({ mutationFn: requestToJoinParty, ...options }),
    cancelJoinRequest: useMutation({ mutationFn: cancelJoinRequest, ...options }),
    acceptJoinRequest: useMutation({ mutationFn: acceptJoinRequest, ...options }),
    declineJoinRequest: useMutation({ mutationFn: declineJoinRequest, ...options }),
    setMode: useMutation({ mutationFn: setPartyMode, ...options }),
    leave: useMutation({ mutationFn: leaveParty, ...options }),
    transferLeadership: useMutation({ mutationFn: transferPartyLeadership, ...options }),
    kick: useMutation({ mutationFn: kickFromParty, ...options }),
  };
}
