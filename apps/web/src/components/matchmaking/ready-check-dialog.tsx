'use client';

import clsx from 'clsx';
import { useMatchmakingMutations } from '@/components/matchmaking/use-matchmaking';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Pill } from '@/components/ui/pill';
import { useNow } from '@/components/ui/use-now';
import type { User } from '@/lib/auth-context';
import { formatClock, type QueueStatus, READY_CHECK_SECONDS } from '@/lib/matchmaking';
import { modeLabel } from '@/lib/party';

type ReadyCheckDialogProps = {
  user: User;
  status: Extract<QueueStatus, { status: 'found' }>;
};

export function ReadyCheckDialog({ user, status }: ReadyCheckDialogProps) {
  const { accept, decline } = useMatchmakingMutations(user.id);
  const now = useNow(250);

  const remaining = Math.max(0, (status.deadline - now) / 1000);
  const accepted = status.youAccepted || accept.isSuccess;

  return (
    <Modal
      open
      title="Match found"
      description={
        accepted
          ? 'Waiting for the other players to accept.'
          : `Accept within ${formatClock(remaining)} to start the match.`
      }
      onClose={() => undefined}
    >
      <div className="flex flex-wrap gap-2">
        <Pill>{modeLabel(status.mode)}</Pill>
        <Pill>
          {status.accepted} of {status.total} ready
        </Pill>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-linear-to-r from-brand to-accent transition-[width] duration-300 ease-linear"
          style={{ width: `${(remaining / READY_CHECK_SECONDS) * 100}%` }}
        />
      </div>

      {accepted ? (
        <div className="mt-5 flex justify-center gap-2">
          {Array.from({ length: status.total }, (_, index) => (
            <span
              key={index}
              className={clsx(
                'size-3 rounded-full transition-colors duration-300',
                index < status.accepted ? 'bg-success' : 'bg-border',
              )}
            />
          ))}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={accept.isPending}
            loading={decline.isPending}
            loadingLabel="Declining the match"
            onClick={() => decline.mutate()}
          >
            Decline
          </Button>
          <Button
            type="button"
            data-autofocus
            disabled={decline.isPending || remaining === 0}
            loading={accept.isPending}
            loadingLabel="Accepting the match"
            onClick={() => accept.mutate()}
          >
            Accept
          </Button>
        </div>
      )}
    </Modal>
  );
}
