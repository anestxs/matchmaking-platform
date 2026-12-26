import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { settingsTabHref } from '@/components/settings/settings-tabs';

const DISCORD_LINK_TOAST_ID = 'discord-link-result';

const DISCORD_LINK_ERRORS: Record<string, string> = {
  discord_already_linked: 'Your account already has a Discord account connected.',
  discord_account_taken:
    'This Discord account is connected to another player. Sign in to that account and disconnect it first.',
  discord_link_expired: 'That connection link has expired. Try connecting again.',
  discord_failed: 'Discord connection did not finish. Try again.',
};

export function useDiscordLinkResult(isReady: boolean) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isLinked = searchParams.get('linked') === 'discord';
  const errorCode = searchParams.get('error');
  const linkError = errorCode ? DISCORD_LINK_ERRORS[errorCode] : undefined;

  useEffect(() => {
    if (!isReady || (!isLinked && !linkError)) return;

    if (linkError) {
      toast.error(linkError, { id: DISCORD_LINK_TOAST_ID, duration: 8000 });
    } else {
      toast.success('Discord account connected.', { id: DISCORD_LINK_TOAST_ID });
    }

    router.replace(settingsTabHref('connections'), { scroll: false });
  }, [isReady, isLinked, linkError, router]);
}
