'use client';

import type { ReactNode } from 'react';
import { Dashboard } from '@/components/home/dashboard';
import { Loader } from '@/components/ui/loader';
import { useAuth } from '@/lib/auth-context';

export function HomeView({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();

  if (status === 'loading') {
    return <Loader size={40} label="Checking your session" className="relative self-center" />;
  }

  if (status === 'authenticated' && user) {
    return <Dashboard user={user} />;
  }

  return children;
}
