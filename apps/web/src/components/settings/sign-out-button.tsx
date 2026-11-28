'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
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
    <Button
      type="button"
      variant="secondary"
      onClick={handleSignOut}
      loading={isSigningOut}
      loadingLabel="Signing out"
    >
      Sign out
    </Button>
  );
}
