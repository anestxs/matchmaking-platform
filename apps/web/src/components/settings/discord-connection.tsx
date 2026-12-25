'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import DiscordIcon from '@/assets/icons/discord.svg';
import { settingsTabHref } from '@/components/settings/settings-tabs';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { type User, useAuth } from '@/lib/auth-context';
import { errorMessage } from '@/lib/error-message';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type PendingAction = 'connect' | 'disconnect';

export function DiscordConnection({ user }: { user: User }) {
  const { reloadUser } = useAuth();
  const [pending, setPending] = useState<PendingAction | null>(null);
  const isConnected = user.providers.includes('DISCORD');
  const isOnlySignInMethod = isConnected && !user.hasPassword;

  async function connect() {
    setPending('connect');

    try {
      const { token } = await api<{ token: string }>('/auth/discord/link/token', {
        method: 'POST',
      });
      const linkUrl = new URL(`${API_URL}/auth/discord/link`);
      linkUrl.searchParams.set('token', token);
      window.location.assign(linkUrl);
    } catch (cause) {
      toast.error(errorMessage(cause));
      setPending(null);
    }
  }

  async function disconnect() {
    setPending('disconnect');

    try {
      await api<{ success: boolean }>('/auth/discord/unlink', { method: 'DELETE' });
      await reloadUser();
      toast.success('Discord account disconnected.');
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setPending(null);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-discord/15 text-discord">
          <DiscordIcon aria-hidden className="size-6" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="font-semibold">Discord</p>
          <p className="text-sm text-muted">
            {isConnected ? 'Connected to your account.' : 'Not connected.'}
          </p>
        </div>

        {isConnected ? (
          <Button
            type="button"
            variant="secondary"
            onClick={disconnect}
            disabled={isOnlySignInMethod}
            loading={pending === 'disconnect'}
            loadingLabel="Disconnecting Discord"
          >
            Disconnect
          </Button>
        ) : (
          <Button
            type="button"
            onClick={connect}
            loading={pending === 'connect'}
            loadingLabel="Opening Discord"
          >
            Connect
          </Button>
        )}
      </div>

      {isOnlySignInMethod ? (
        <p className="mt-4 text-sm text-muted">
          Discord is your only way to sign in.{' '}
          <Link
            href={settingsTabHref('security')}
            replace
            scroll={false}
            className="font-medium text-brand hover:underline"
          >
            Set a password
          </Link>{' '}
          before you disconnect it.
        </p>
      ) : null}
    </div>
  );
}
