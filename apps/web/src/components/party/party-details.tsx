'use client';

import { useId } from 'react';
import { toast } from 'sonner';
import CheckIcon from '@/assets/icons/check.svg';
import CrownIcon from '@/assets/icons/crown.svg';
import XIcon from '@/assets/icons/x.svg';
import { FriendRow } from '@/components/friends/friend-row';
import { useFriendsDrawer } from '@/components/friends/friends-drawer-context';
import { ModePicker } from '@/components/party/mode-picker';
import { PartySlot } from '@/components/party/party-slot';
import { usePartyMutations } from '@/components/party/use-party';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Pill } from '@/components/ui/pill';
import type { User } from '@/lib/auth-context';
import { playerId } from '@/lib/friends';
import { MAX_PARTY_SIZE, modeLabel, MODES, type Party } from '@/lib/party';

type PartyDetailsProps = {
  user: User;
  party: Party;
};

export function PartyDetails({ user, party }: PartyDetailsProps) {
  const headingId = useId();
  const {
    setMode,
    leave,
    kick,
    cancel,
    acceptJoinRequest,
    declineJoinRequest,
    transferLeadership,
  } = usePartyMutations(user.id);
  const { openDrawer } = useFriendsDrawer();

  const isLeader = party.leaderId === user.id;
  const mode = setMode.isPending ? setMode.variables : party.mode;
  const size = MODES.find((option) => option.value === mode)?.size ?? party.size;
  const taken = party.members.length + party.invitations.length;
  const openSlots = Math.max(0, size - taken);

  return (
    <section aria-labelledby={headingId} className="animate-fade-in motion-reduce:animate-none">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id={headingId} className="text-lg font-semibold tracking-tight">
            Your party
          </h2>
          <p className="text-sm text-muted tabular-nums">
            {party.members.length}/{size} players
          </p>
        </div>

        {isLeader ? (
          <ModePicker
            value={mode}
            memberCount={party.members.length}
            onChange={(mode) => setMode.mutate(mode)}
          />
        ) : (
          <Pill>{modeLabel(party.mode)}</Pill>
        )}
      </div>

      <ul className="mt-5 flex flex-col">
        {party.members.map((member) => {
          const id = playerId(member.user);
          const isSelf = member.user.id === user.id;
          const detail = [
            member.user.id === party.leaderId ? 'Leader' : null,
            isSelf ? 'You' : null,
          ]
            .filter(Boolean)
            .join(', ');

          return (
            <FriendRow key={member.user.id} user={member.user} detail={detail || undefined}>
              {isLeader && !isSelf ? (
                <IconButton
                  label={`Make ${id} the party leader`}
                  tone="brand"
                  disabled={
                    transferLeadership.isPending && transferLeadership.variables === member.user.id
                  }
                  onClick={() =>
                    transferLeadership.mutate(member.user.id, {
                      onSuccess: () => toast.success(`${id} is now the party leader.`),
                    })
                  }
                >
                  <CrownIcon aria-hidden className="size-4" />
                </IconButton>
              ) : null}
              {isLeader && !isSelf ? (
                <IconButton
                  label={`Remove ${id} from the party`}
                  tone="danger"
                  disabled={kick.isPending && kick.variables === member.user.id}
                  onClick={() =>
                    kick.mutate(member.user.id, {
                      onSuccess: () => toast.success(`Removed ${id} from the party.`),
                    })
                  }
                >
                  <XIcon aria-hidden className="size-4" />
                </IconButton>
              ) : null}
            </FriendRow>
          );
        })}

        {party.invitations.map((invitation) => (
          <FriendRow key={invitation.id} user={invitation.user} detail="Invited" muted>
            {isLeader ? (
              <IconButton
                label={`Cancel the invitation for ${playerId(invitation.user)}`}
                tone="danger"
                disabled={cancel.isPending && cancel.variables === invitation.id}
                onClick={() =>
                  cancel.mutate(invitation.id, {
                    onSuccess: () => toast.success('Invitation canceled.'),
                  })
                }
              >
                <XIcon aria-hidden className="size-4" />
              </IconButton>
            ) : null}
          </FriendRow>
        ))}

        {party.joinRequests.map((request) => {
          const id = playerId(request.user);
          const busy =
            (acceptJoinRequest.isPending && acceptJoinRequest.variables === request.id) ||
            (declineJoinRequest.isPending && declineJoinRequest.variables === request.id);

          return (
            <FriendRow key={request.id} user={request.user} detail="Wants to join" muted>
              {isLeader ? (
                <>
                  <IconButton
                    label={`Accept ${id} into the party`}
                    tone="brand"
                    disabled={busy || party.members.length >= size}
                    onClick={() =>
                      acceptJoinRequest.mutate(request.id, {
                        onSuccess: () => toast.success(`${id} joined your party.`),
                      })
                    }
                  >
                    <CheckIcon aria-hidden className="size-4" />
                  </IconButton>
                  <IconButton
                    label={`Decline ${id}'s join request`}
                    tone="danger"
                    disabled={busy}
                    onClick={() =>
                      declineJoinRequest.mutate(request.id, {
                        onSuccess: () => toast.success('Join request declined.'),
                      })
                    }
                  >
                    <XIcon aria-hidden className="size-4" />
                  </IconButton>
                </>
              ) : null}
            </FriendRow>
          );
        })}

        {Array.from({ length: Math.max(0, MAX_PARTY_SIZE - taken) }, (_, index) => (
          <PartySlot
            key={index}
            open={index < openSlots}
            onInvite={isLeader ? () => openDrawer('browse') : undefined}
          />
        ))}
      </ul>

      <div className="mt-5 flex justify-end">
        <Button
          type="button"
          variant="secondary"
          loading={leave.isPending}
          loadingLabel="Leaving the party"
          onClick={() =>
            leave.mutate(undefined, { onSuccess: () => toast.success('You left the party.') })
          }
        >
          Leave party
        </Button>
      </div>
    </section>
  );
}
