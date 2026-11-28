'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AccountSection } from '@/components/settings/account-section';
import { ProfileHeader } from '@/components/settings/profile-header';
import { SignOutButton } from '@/components/settings/sign-out-button';
import { Glow } from '@/components/ui/glow';
import { Loader } from '@/components/ui/loader';
import { useAuth } from '@/lib/auth-context';

export function SettingsView() {
  const router = useRouter();
  const { status, user } = useAuth();

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace('/login');
    }
  }, [status, router]);

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <Glow />

      <div className="relative mx-auto flex w-full max-w-2xl flex-col px-6 pt-24 pb-16">
        {status === 'authenticated' && user ? (
          <div className="flex animate-rise-in flex-col gap-8 motion-reduce:animate-none">
            <ProfileHeader user={user} />
            <AccountSection user={user} />
            <div className="flex justify-center">
              <SignOutButton />
            </div>
          </div>
        ) : (
          <Loader size={40} label="Checking your session" className="mt-16 self-center" />
        )}
      </div>
    </main>
  );
}
