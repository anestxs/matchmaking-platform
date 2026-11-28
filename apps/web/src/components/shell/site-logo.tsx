'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/ui/logo';
import { useAuth } from '@/lib/auth-context';

export function SiteLogo() {
  const { status } = useAuth();
  const pathname = usePathname();

  if (pathname === '/' && status !== 'authenticated') return null;

  return (
    <Link
      href="/"
      aria-label="Matchmaking Platform, back to home"
      className="fixed top-4 left-4 z-50 inline-flex rounded-[22%] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <Logo size={42} />
    </Link>
  );
}
