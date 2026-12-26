'use client';

import clsx from 'clsx';
import ArrowsMoveIcon from '@/assets/icons/arrows-move.svg';
import LogInIcon from '@/assets/icons/log-in.svg';
import { FriendRow } from '@/components/friends/friend-row';
import { TeamMemberControls } from '@/components/tournaments/team-member-controls';
import { TeamOpenSlot } from '@/components/tournaments/team-open-slot';
import { useTournamentMutations } from '@/components/tournaments/use-tournaments';
import { IconButton } from '@/components/ui/icon-button';
import { type FriendUser, playerId } from '@/lib/friends';
import { participantOf, type Tournament, type TournamentTeam } from '@/lib/tournaments';

type TeamCardProps = {
  viewerId: string;
  tournament: Tournament;
  team: TournamentTeam;
  editable?: boolean;
  moving?: FriendUser | null;
  onMove?: (user: FriendUser | null) => void;
};

export function TeamCard({
  viewerId,
  tournament,
  team,
  editable = false,
  moving = null,
  onMove = () => undefined,
}: TeamCardProps) {
  const { move } = useTournamentMutations(viewerId);

  const isCreator = tournament.creatorId === viewerId;
  const viewer = participantOf(tournament, viewerId);
  const onTeam = (userId: string) => team.members.some((member) => member.user.id === userId);
  const isYours = onTeam(viewerId);
  const filled = team.members.length > 0;

  function slotAction(index: number) {
    if (!editable || index > 0 || team.number === null) return undefined;

    const number = team.number;
    const target = moving ?? (viewer?.role === 'PLAYER' && !isYours ? viewer.user : null);

    if (!target || onTeam(target.id)) return undefined;
    if (!moving && viewer?.locked && !isCreator) return undefined;

    const self = target.id === viewerId;
    const label = self ? `Join ${team.name}` : `Move ${playerId(target)} to ${team.name}`;

    return (
      <IconButton
        label={label}
        tone="brand"
        disabled={move.isPending}
        onClick={() =>
          move.mutate(
            { tournamentId: tournament.id, userId: target.id, team: number },
            { onSuccess: () => onMove(null) },
          )
        }
      >
        {self ? (
          <LogInIcon aria-hidden className="size-4" />
        ) : (
          <ArrowsMoveIcon aria-hidden className="size-4" />
        )}
      </IconButton>
    );
  }

  return (
    <div
      className={clsx(
        'rounded-xl border p-4 transition-colors',
        isYours ? 'border-brand/60' : 'border-border',
        filled ? 'holo' : 'bg-background/40',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{team.name}</h3>
        <span className="text-sm text-muted tabular-nums">
          {filled ? (
            <>
              Avg <span className="font-semibold text-foreground">{team.avgMmr}</span>
              {' · '}
            </>
          ) : null}
          {team.members.length}/{tournament.teamSize}
        </span>
      </div>

      <ul className="mt-3 flex flex-col">
        {team.members.map((member) => {
          const detail = [
            member.user.id === tournament.creatorId ? 'Creator' : null,
            member.user.id === viewerId ? 'You' : null,
            member.locked ? 'Locked' : null,
          ]
            .filter(Boolean)
            .join(', ');

          return (
            <FriendRow key={member.user.id} user={member.user} detail={detail || undefined}>
              {editable && isCreator ? (
                <TeamMemberControls
                  viewerId={viewerId}
                  tournamentId={tournament.id}
                  member={member}
                  moving={moving?.id === member.user.id}
                  swapWith={moving && !onTeam(moving.id) ? moving : null}
                  onMove={onMove}
                />
              ) : (
                <span className="text-sm font-semibold tabular-nums">{member.mmr}</span>
              )}
            </FriendRow>
          );
        })}

        {Array.from({ length: Math.max(0, team.openSlots) }, (_, index) => (
          <TeamOpenSlot key={index} action={slotAction(index)} />
        ))}
      </ul>
    </div>
  );
}
