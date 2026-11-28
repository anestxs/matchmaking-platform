'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import SettingsIcon from '@/assets/icons/settings.svg';
import { useAuth } from '@/lib/auth-context';

export function SettingsLink() {
  const pathname = usePathname();
  const { status } = useAuth();

  if (status !== 'authenticated') return null;

  const isActive = pathname === '/settings';

  return (
    <Link
      href="/settings"
      aria-label="Settings"
      title="Settings"
      aria-current={isActive ? 'page' : undefined}
      className={clsx(
        'group flex size-10.5 items-center justify-center rounded-full border border-border bg-surface shadow-lg shadow-brand/5 transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        isActive ? 'text-brand' : 'text-muted hover:text-foreground',
      )}
    >
      <SettingsIcon
        aria-hidden
        className="size-5 transition-transform duration-500 group-hover:rotate-90 motion-reduce:transition-none"
      />
    </Link>
  );
}
