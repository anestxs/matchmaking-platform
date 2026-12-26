'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SessionRow } from '@/components/settings/session-row';
import { SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import type { User } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';
import {
  describeDevice,
  fetchSessions,
  revokeOtherSessions,
  revokeSession,
  sessionsQueryKey,
} from '@/lib/sessions';

export function SessionsSection({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: sessionsQueryKey(user.id),
    queryFn: fetchSessions,
  });

  const options = {
    onError: (cause: unknown) => toast.error(errorMessage(cause)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: sessionsQueryKey(user.id) }),
  };
  const revoke = useMutation({ mutationFn: revokeSession, ...options });
  const revokeOthers = useMutation({ mutationFn: revokeOtherSessions, ...options });

  const others = data?.filter((session) => !session.current).length ?? 0;

  function content() {
    if (isError) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted">Could not load your devices.</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      );
    }

    if (isPending) {
      return <Loader size={24} label="Loading your devices" className="py-4" />;
    }

    return (
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-2">
          {data.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              pending={revoke.isPending && revoke.variables === session.id}
              onRevoke={(target) =>
                revoke.mutate(target.id, {
                  onSuccess: () =>
                    toast.success(`Signed out ${describeDevice(target.device).name}.`),
                })
              }
            />
          ))}
        </ul>

        {others > 0 ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              loading={revokeOthers.isPending}
              loadingLabel="Signing out other devices"
              onClick={() =>
                revokeOthers.mutate(undefined, {
                  onSuccess: () => toast.success('Signed out of every other device.'),
                })
              }
            >
              Sign out other devices
            </Button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <SettingsSection
      title="Devices"
      description="Where you are signed in. A device you sign out has to sign in again."
    >
      {content()}
    </SettingsSection>
  );
}
