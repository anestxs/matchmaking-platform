'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import LogOutIcon from '@/assets/icons/log-out.svg';
import { settingsNavItemClasses } from '@/components/settings/settings-nav-link';
import { Loader } from '@/components/ui/loader';
import { useAuth } from '@/lib/auth-context';

export function SignOutButton() {
  const { signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);

    try {
      await signOut();
      toast.success('You are signed out.');
    } catch {
      toast.error('Could not reach the server. You are signed out on this device only.');
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isSigningOut}
      aria-busy={isSigningOut || undefined}
      className={settingsNavItemClasses()}
    >
      {isSigningOut ? (
        <Loader tone="current" size={12} label="Signing out" className="w-4.5 justify-center" />
      ) : (
        <LogOutIcon aria-hidden className="size-4.5" />
      )}
      Sign out
    </button>
  );
}
