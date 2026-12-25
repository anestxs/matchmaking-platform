'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SettingsLoading } from '@/components/settings/settings-loading';
import { SettingsNav } from '@/components/settings/settings-nav';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { toSettingsTab } from '@/components/settings/settings-tabs';
import { useDiscordLinkResult } from '@/components/settings/use-discord-link-result';
import { Glow } from '@/components/ui/glow';
import { useAuth } from '@/lib/auth-context';

export function SettingsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, user } = useAuth();
  const activeTab = toSettingsTab(searchParams.get('tab'));

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace('/login');
    }
  }, [status, router]);

  useDiscordLinkResult(status === 'authenticated');

  if (status !== 'authenticated' || !user) {
    return <SettingsLoading />;
  }

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <Glow />

      <div className="relative mx-auto grid w-full max-w-5xl animate-rise-in gap-6 px-6 pt-24 pb-16 motion-reduce:animate-none md:grid-cols-[16rem_1fr] md:gap-8">
        <h1 className="sr-only">Settings</h1>
        <SettingsNav user={user} activeTab={activeTab} />

        <div key={activeTab} className="min-w-0 animate-rise-in motion-reduce:animate-none">
          <SettingsPanel tab={activeTab} user={user} />
        </div>
      </div>
    </main>
  );
}
