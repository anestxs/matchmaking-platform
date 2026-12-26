'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/error-message';
import {
  acceptTournamentInvitation,
  cancelTournament,
  cancelTournamentInvitation,
  createTournament,
  currentTournamentQueryKey,
  declineTournamentInvitation,
  dismissTournament,
  fetchCurrentTournament,
  fetchTournamentInvitations,
  inviteToTournament,
  joinTournament,
  leaveTournament,
  moveToTeam,
  setParticipantLocked,
  setTournamentRole,
  startTournament,
  swapParticipants,
  type TournamentRole,
  tournamentInvitationsQueryKey,
} from '@/lib/tournaments';

export function useCurrentTournament(userId: string) {
  return useQuery({
    queryKey: currentTournamentQueryKey(userId),
    queryFn: fetchCurrentTournament,
  });
}

export function useTournamentInvitations(userId: string) {
  return useQuery({
    queryKey: tournamentInvitationsQueryKey(userId),
    queryFn: fetchTournamentInvitations,
  });
}

export function useRefreshTournaments(userId: string) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: currentTournamentQueryKey(userId) }),
      queryClient.invalidateQueries({ queryKey: tournamentInvitationsQueryKey(userId) }),
    ]);
}

type RoleChange = { tournamentId: string; userId: string; role: TournamentRole };
type InviteInput = { tournamentId: string; nickname: string; tag: string };
type TeamMove = { tournamentId: string; userId: string; team: number };
type TeamSwap = { tournamentId: string; userId: string; withUserId: string };
type LockChange = { tournamentId: string; userId: string; locked: boolean };
type InvitationRef = { tournamentId: string; invitationId: string };

export function useTournamentMutations(userId: string) {
  const refresh = useRefreshTournaments(userId);
  const onError = (cause: unknown) => toast.error(errorMessage(cause));
  const options = { onError, onSettled: refresh };

  return {
    create: useMutation({ mutationFn: createTournament, ...options }),
    join: useMutation({ mutationFn: joinTournament, ...options }),
    invite: useMutation({
      mutationFn: ({ tournamentId, nickname, tag }: InviteInput) =>
        inviteToTournament(tournamentId, nickname, tag),
      ...options,
    }),
    cancelInvitation: useMutation({
      mutationFn: ({ tournamentId, invitationId }: InvitationRef) =>
        cancelTournamentInvitation(tournamentId, invitationId),
      ...options,
    }),
    accept: useMutation({ mutationFn: acceptTournamentInvitation, ...options }),
    decline: useMutation({ mutationFn: declineTournamentInvitation, ...options }),
    setRole: useMutation({
      mutationFn: ({ tournamentId, userId: targetId, role }: RoleChange) =>
        setTournamentRole(tournamentId, targetId, role),
      ...options,
    }),
    move: useMutation({
      mutationFn: ({ tournamentId, userId: targetId, team }: TeamMove) =>
        moveToTeam(tournamentId, targetId, team),
      ...options,
    }),
    swap: useMutation({
      mutationFn: ({ tournamentId, userId: targetId, withUserId }: TeamSwap) =>
        swapParticipants(tournamentId, targetId, withUserId),
      ...options,
    }),
    lock: useMutation({
      mutationFn: ({ tournamentId, userId: targetId, locked }: LockChange) =>
        setParticipantLocked(tournamentId, targetId, locked),
      ...options,
    }),
    start: useMutation({ mutationFn: startTournament, ...options }),
    cancel: useMutation({ mutationFn: cancelTournament, ...options }),
    leave: useMutation({ mutationFn: leaveTournament, ...options }),
    dismiss: useMutation({ mutationFn: dismissTournament, ...options }),
  };
}
