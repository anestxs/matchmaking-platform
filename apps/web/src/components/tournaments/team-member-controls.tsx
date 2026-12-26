'use client';

import clsx from 'clsx';
import ArrowsMoveIcon from '@/assets/icons/arrows-move.svg';
import EyeIcon from '@/assets/icons/eye.svg';
import LockIcon from '@/assets/icons/lock.svg';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { IconButton } from '@/components/ui/icon-button';
import { type FriendUser, playerId } from '@/lib/friends';
import type { TournamentTeamMember } from '@/lib/tournaments';

type TeamMemberControlsProps = {
  viewerId: string;
  tournamentId: string;
  member: TournamentTeamMember;
  moving: boolean;
  swapWith: FriendUser | null;
  onMove: (user: FriendUser | null) => void;
};

export function TeamMemberControls({
  viewerId,
  tournamentId,
  member,
  moving,
  swapWith,
  onMove,
}: TeamMemberControlsProps) {
  const { lock, setRole, swap } = useTournamentMutations(viewerId);
  const id = playerId(member.user);
  const target = { tournamentId, userId: member.user.id };

  return (
    <>
      {swapWith ? (
        <IconButton
          label={`Swap ${playerId(swapWith)} with ${id}`}
          tone="brand"
          disabled={swap.isPending}
          onClick={() =>
            swap.mutate({ ...target, withUserId: swapWith.id }, { onSuccess: () => onMove(null) })
          }
        >
          <ArrowsMoveIcon aria-hidden className="size-4 text-brand" />
        </IconButton>
      ) : (
        <IconButton
          label={moving ? `Stop moving ${id}` : `Move ${id} to another team`}
          tone="brand"
          aria-pressed={moving}
          onClick={() => onMove(moving ? null : member.user)}
        >
          <ArrowsMoveIcon aria-hidden className={clsx('size-4', moving && 'text-brand')} />
        </IconButton>
      )}
      <IconButton
        label={member.locked ? `Unlock ${id}` : `Lock ${id} on this team`}
        tone="brand"
        aria-pressed={member.locked}
        disabled={lock.isPending && lock.variables.userId === member.user.id}
        onClick={() => lock.mutate({ ...target, locked: !member.locked })}
      >
        <LockIcon aria-hidden className={clsx('size-4', member.locked && 'text-brand')} />
      </IconButton>
      <IconButton
        label={`Move ${id} to spectators`}
        tone="brand"
        disabled={setRole.isPending && setRole.variables.userId === member.user.id}
        onClick={() => setRole.mutate({ ...target, role: 'SPECTATOR' })}
      >
        <EyeIcon aria-hidden className="size-4" />
      </IconButton>
    </>
  );
}
